import { randomUUID, timingSafeEqual } from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync } from "node:fs";
import { it, expect, afterEach, vi } from "vitest";
import worker from "../src/worker";
import { defaults } from "../src/config";
import { dayKey } from "../src/policy";

// Run the actual HTTP handlers against the application migrations. This adapter
// counts D1 round trips and supports deterministic failures inside transactions.
function setup() {
	const sql = new DatabaseSync(":memory:");
	for (const name of ["0001_init", "0002_rights"])
		sql.exec(readFileSync("migrations/" + name + ".sql", "utf8"));
	sql
		.prepare("INSERT INTO revisions(body,author,created) VALUES(?,?,0)")
		.run(JSON.stringify(defaults), "test");
	sql.exec("UPDATE state SET active=1");
	let calls = 0;
	function prepare(query: string) {
		const statement = sql.prepare(query);
		let args: SQLInputValue[] = [];
		return {
			bind(...values: SQLInputValue[]) {
				args = values;
				return this;
			},
			first(column?: string) {
				calls++;
				const x = statement.get(...args);
				return (column ? x?.[column] : x) ?? null;
			},
			execute() {
				const results = statement.all(...args);
				return {
					results,
					meta: { changes: sql.prepare("SELECT changes() AS n").get()!.n },
				};
			},
			run() {
				calls++;
				return this.execute();
			},
		};
	}
	const db = {
		prepare,
		async batch(items: ReturnType<typeof prepare>[]) {
			calls++;
			sql.exec("BEGIN");
			try {
				const ret = items.map((s) => s.execute());
				sql.exec("COMMIT");
				return ret;
			} catch (error) {
				sql.exec("ROLLBACK");
				throw error;
			}
		},
	};
	const env = { DB: db as unknown as D1Database, SESSION_SECRET: randomUUID() };
	vi.stubGlobal("crypto", {
		getRandomValues: crypto.getRandomValues.bind(crypto),
		subtle: {
			timingSafeEqual,
			sign: crypto.subtle.sign.bind(crypto.subtle),
			importKey: vi.fn(crypto.subtle.importKey.bind(crypto.subtle)),
		},
	});
	const origin = "https://local.example";
	const call = (path: string, cookie = "", data?: unknown) =>
		worker.fetch(
			new Request(origin + "/api/" + path, {
				method: data === undefined ? "GET" : "POST",
				headers: { cookie, origin, "content-type": "application/json" },
				body: JSON.stringify(data),
			}),
			env,
		);
	const issue = async () =>
		(await call("today")).headers.get("set-cookie")!.split(";")[0];
	const query = {
		day: dayKey(),
		id: randomUUID(),
		topic: "today",
		system: "cards",
		deck: "tarot",
		mode: "general",
		count: 3,
		consent: false,
		binding: "1".repeat(64),
		facts: {},
	};
	const metrics = () =>
		sql.prepare("SELECT total,fallback,helpful,other FROM metrics").all();
	return { db, sql, query, call, issue, metrics, count: () => calls };
}
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});
it("serves a published reading without reloading the same revision and keeps replays pinned", async () => {
	const { issue, sql, query, call, count } = setup();
	const token = await issue();
	const initial = count();
	const result = await call("read", token, query);
	expect(result.status).toBe(200);
	const receipt = await result.json();
	const cost = count() - initial;
	expect(crypto.subtle.importKey).toHaveBeenCalledTimes(2);
	sql
		.prepare("INSERT INTO revisions(body,author,created) VALUES(?,?,0)")
		.run(JSON.stringify({ ...defaults, digitOffset: 5 }), "test");
	sql.exec("UPDATE state SET active=2");
	expect(await (await call("read", token, query)).json()).toEqual(receipt);
	expect(
		await (await call("read", token, { ...query, id: randomUUID() })).json(),
	).toMatchObject({ version: 2, offset: 5 });
	expect(initial).toBeLessThanOrEqual(2);
	expect(cost).toBeLessThanOrEqual(6);
	sql.close();
});
it("resumes a reserved draw after a failed write and counts that fallback exactly once", async () => {
	const { issue, sql, query, call, metrics } = setup();
	const token = await issue();
	sql.exec(
		"CREATE TRIGGER fail_count BEFORE INSERT ON metrics BEGIN SELECT RAISE(ABORT,'temporary'); END;",
	);
	expect((await call("read", token, query)).status).toBe(503);
	const pending = sql.prepare("SELECT draw,choice FROM requests").get()!;
	expect(pending.choice).toBeNull();
	expect((await call("read", token, query)).status).toBe(409);
	sql.exec("DROP TRIGGER fail_count;UPDATE requests SET created=created-16000");
	const restored = (await (await call("read", token, query)).json()) as {
		cards: { id: string; reversed: boolean }[];
	};
	expect(restored.cards.map((c) => [c.id, c.reversed])).toEqual(
		JSON.parse(String(pending.draw)),
	);
	expect(await (await call("read", token, query)).json()).toEqual(restored);
	expect(metrics()).toEqual([{ total: 1, fallback: 1, helpful: 0, other: 0 }]);
	expect(await (await call("today", token)).json()).toMatchObject({ used: 1 });
	sql.close();
});
it("rolls back feedback on counter failure and credits only the original guest once", async () => {
	const { issue, sql, query, call, metrics } = setup();
	const token = await issue();
	const feedback = (cookie: string) =>
		call("feedback", cookie, { id: query.id, value: 1 });
	expect((await call("read", token, query)).status).toBe(200);
	expect((await feedback(await issue())).status).toBe(409);
	sql.exec(
		"CREATE TRIGGER fail_rating BEFORE UPDATE ON metrics BEGIN SELECT RAISE(ABORT,'temporary'); END;",
	);
	expect((await feedback(token)).status).toBe(503);
	sql.exec("DROP TRIGGER fail_rating");
	expect((await feedback(token)).status).toBe(200);
	expect((await feedback(token)).status).toBe(409);
	expect(metrics()).toEqual([{ total: 1, fallback: 0, helpful: 1, other: 0 }]);
	sql.close();
});
it("changes the effective quota day at Bangkok midnight without changing the guest cookie", async () => {
	const time = vi
		.spyOn(Date, "now")
		.mockReturnValue(Date.parse("2027-01-01T16:59:59.999Z"));
	const { issue, sql, query, call } = setup();
	const token = await issue();
	expect((await call("read", token, query)).status).toBe(200);
	time.mockReturnValue(Date.parse("2027-01-01T17:00:00Z"));
	expect((await call("read", token, query)).status).toBe(409);
	expect(await (await call("today", token)).json()).toMatchObject({
		day: "2027-01-02",
		used: 0,
		overviewUsed: 0,
	});
	expect(
		(
			await call("read", token, {
				...query,
				id: randomUUID(),
				day: "2027-01-02",
			})
		).status,
	).toBe(200);
	sql.close();
});

it("keeps one receipt and counter when a delayed completion loses to recovery", async () => {
	const { db, sql, issue, query, call, metrics } = setup();
	const token = await issue();
	const normal = db.batch.bind(db);
	let entered!: () => void, resume!: () => void;
	const started = new Promise<void>((resolve) => {
			entered = resolve;
		}),
		waiting = new Promise<void>((resolve) => {
			resume = resolve;
		});
	vi.spyOn(db, "batch").mockImplementationOnce(async (items) => {
		entered();
		await waiting;
		return normal(items);
	});
	const original = call("read", token, query);
	await started;
	sql.exec("UPDATE requests SET created=created-16000");
	const retried = await call("read", token, query);
	resume();
	const response = await original;
	expect(response.status).toBe(200);
	expect(retried.status).toBe(200);
	expect(await response.json()).toEqual(await retried.json());
	expect(metrics()).toEqual([{ total: 1, fallback: 1, helpful: 0, other: 0 }]);
	sql.close();
});
