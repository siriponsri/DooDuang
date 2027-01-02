import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync } from "node:fs";
import { it, expect, afterEach, vi } from "vitest";
import worker from "../src/worker";
import { defaults } from "../src/config";
import { dayKey, ownerStatement } from "../src/policy";
import { originals } from "../src/readings";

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
			all() {
				return this.run();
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
			digest: crypto.subtle.digest.bind(crypto.subtle),
			sign: crypto.subtle.sign.bind(crypto.subtle),
			importKey: vi.fn(crypto.subtle.importKey.bind(crypto.subtle)),
		},
	});
	const origin = "https://local.example";
	const call = (path: string, cookie = "", data?: unknown, csrf = "") =>
		worker.fetch(
			new Request(origin + "/api/" + path, {
				method: data === undefined ? "GET" : "POST",
				headers: {
					cookie,
					origin,
					"content-type": "application/json",
					"X-CSRF": csrf,
				},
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
	vi.useRealTimers();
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
it("publishes the owner's edited predictions to new readings only", async () => {
	const { issue, sql, query, call } = setup();
	// A revision saved before predictions were editable.
	const { readings: _, ...old } = defaults;
	sql.prepare("UPDATE revisions SET body=? WHERE id=1").run(JSON.stringify(old));
	const password = "a".repeat(64),
		email = "owner@example.test";
	sql
		.prepare("INSERT INTO admin_users(email,salt,verifier,enabled) VALUES(?,?,?,1)")
		.run(
			email,
			"salt",
			"v1:" + createHash("sha256").update("DD1:salt:" + password).digest("hex"),
		);
	const cookie = (await call("login", "", { email, password })).headers
		.get("set-cookie")!
		.split(";")[0];
	const state = async () =>
		(await (await call("admin/state", cookie)).json()) as {
			csrf: string;
			generation: number;
			draft: typeof defaults;
		};
	const first = await state();
	expect(first.draft.readings).toEqual({});
	const change = async (data: object) => {
		const s = await state();
		return call("admin/change", cookie, { generation: s.generation, ...data }, s.csrf);
	};
	const token = await issue();
	const before = await (await call("read", token, query)).json();
	expect(before).toMatchObject({ readings: {} });

	const save = (readings: object) =>
		change({ action: "save", body: { ...first.draft, readings } });
	expect((await save({ "cups-01/0/4": "no date" })).status).toBe(400);
	expect((await save({ "unknown/0/1": "x" })).status).toBe(400);
	// Every line edited at full length: the largest draft must fit, and any card shows its edits.
	const readings = Object.fromEntries(
		[...originals].map(([key, text]) => [
			key,
			(key + (text.match(/{[dm]}/)?.[0] ?? "")).padEnd(240, "ก"),
		]),
	);
	const only = (...prefixes: string[]) =>
		Object.fromEntries(
			Object.entries(readings).filter(([key]) =>
				prefixes.some((x) => key.startsWith(x)),
			),
		);
	// The large limit is the owner's only, and every other field at its longest still fits.
	const huge = { text: "ก".repeat(700000) };
	expect((await call("admin/change", "", huge)).status).toBe(401);
	expect((await call("admin/change", cookie, huge, "wrong")).status).toBe(403);
	expect(await (await change(huge)).json()).toEqual({ error: "size" });
	const long = "ก".repeat(400),
		ids = Array.from({ length: 60 }, (_, i) => "a".repeat(30) + i);
	const largest = {
		...defaults,
		readings,
		custom: ids.map((id) => ({ id, name: long, meaning: long })),
		rules: ids.map((id) => ({
			id,
			system: "glossary",
			topic: "choice",
			title: long,
			text: long,
			source: "DD-ORIGINAL",
			section: long,
			rights: "original",
			verified: false,
		})),
		blocked: Array(20).fill(long),
		notice: long,
		credit: long,
	};
	expect((await change({ action: "save", body: largest })).status).toBe(200);
	expect((await save(readings)).status).toBe(200);
	expect(await (await change({ action: "test" })).json()).toEqual({
		error: "rights",
	});
	expect(
		(await change({ action: "approve", password, statement: ownerStatement })).status,
	).toBe(200);
	expect(await (await change({ action: "test" })).json()).toMatchObject({
		passed: true,
	});
	// A tested draft is still private.
	expect(
		await (
			await call("read", await issue(), { ...query, id: randomUUID() })
		).json(),
	).toMatchObject({ readings: {} });
	expect((await change({ action: "publish", password })).status).toBe(200);

	expect(await (await call("read", token, query)).json()).toEqual(before);
	const receipt = (await (
		await call("read", token, { ...query, id: randomUUID() })
	).json()) as { cards: { id: string; reversed: boolean }[]; readings: object };
	expect(receipt.readings).toEqual(
		only(...receipt.cards.map((x) => x.id + "/" + Number(x.reversed) + "/")),
	);
	const year = await call("read", token, {
		...query,
		id: randomUUID(),
		mode: "overview",
		system: "life",
		deck: "",
		facts: { life: 3, thai: 4 },
	});
	expect(await year.json()).toMatchObject({
		readings: only("year/"),
		cards: [],
	});
	sql.close();
});
it("lets one guest open either reading as often as they like", async () => {
	const { issue, sql, query, call, metrics } = setup();
	const token = await issue();
	const year = {
		...query,
		mode: "overview",
		system: "life",
		deck: "",
		facts: { life: 3, thai: 4 },
	};
	for (let i = 0; i < 8; i++)
		for (const q of [query, year])
			expect(
				(await call("read", token, { ...q, id: randomUUID() })).status,
			).toBe(200);
	expect(metrics()).toMatchObject([{ total: 16 }]);
	sql.close();
});
it("replays a request whose twin took the last place of the day", async () => {
	const { db, issue, sql, query, call, metrics } = setup();
	const token = await issue();
	expect((await call("read", token, { ...query, id: randomUUID() })).status).toBe(200);
	sql.exec("UPDATE limits SET n=1799 WHERE k LIKE 'total:%'");
	const prepare = db.prepare;
	let twin: Response | undefined;
	db.prepare = (text) => {
		const statement = prepare(text);
		if (!twin && text.startsWith("INSERT INTO limits")) {
			db.prepare = prepare;
			const first = statement.first.bind(statement);
			statement.first = (async (column?: string) => {
				twin = await call("read", token, query);
				return first(column);
			}) as unknown as typeof first;
		}
		return statement;
	};
	const late = await call("read", token, query);
	expect(late.status).toBe(200);
	expect(await late.json()).toEqual(await twin!.json());
	expect((await call("read", token, { ...query, id: randomUUID() })).status).toBe(429);
	expect(metrics()).toMatchObject([{ total: 2 }]);
	sql.close();
});
it("counts a reading that crosses midnight in Bangkok toward the day it opened", async () => {
	const midnight = Date.parse("2027-01-01T17:00:00Z"),
		time = vi.spyOn(Date, "now").mockReturnValue(midnight - 1);
	const { issue, sql, query, call } = setup();
	const token = await issue();
	const sign = crypto.subtle.sign;
	vi.spyOn(crypto.subtle, "sign").mockImplementation((...args) => {
		time.mockReturnValue(midnight);
		return sign(...args);
	});
	expect((await call("read", token, query)).status).toBe(200);
	const next = { ...query, id: randomUUID(), day: "2027-01-02" };
	expect((await call("read", token, next)).status).toBe(200);
	expect(sql.prepare("SELECT n FROM limits").all()).toEqual(Array(4).fill({ n: 1 }));
	sql.close();
});
it("counts only wrong passwords toward the sign-in limit", async () => {
	vi.useFakeTimers({ now: 1_800_000_000_000, toFake: ["Date"] });
	const { sql, call } = setup();
	const email = "owner@example.test",
		good = "a".repeat(64);
	sql
		.prepare(
			"INSERT INTO admin_users(email,salt,verifier,enabled) VALUES(?,?,?,1)",
		)
		.run(
			email,
			"salt",
			"v1:" +
				createHash("sha256")
					.update("DD1:salt:" + good)
					.digest("hex"),
		);
	const login = async (password: string) =>
		(await call("login", "", { email, password })).status;
	for (let i = 0; i < 12; i++) expect(await login(good)).toBe(200);
	// Midnight in Bangkok passes during a correct check: its own count is the one given back.
	const midnight = Date.parse("2027-01-15T17:00:00Z");
	vi.setSystemTime(midnight - 1);
	const digest = crypto.subtle.digest;
	vi.spyOn(crypto.subtle, "digest").mockImplementation((...args) => {
		vi.setSystemTime(midnight);
		return digest(...args);
	});
	expect(await login(good)).toBe(200);
	expect(sql.prepare("SELECT max(n) AS n FROM limits").get()!.n).toBe(0);
	for (let i = 0; i < 10; i++) expect(await login("b".repeat(64))).toBe(401);
	expect(await login(good)).toBe(401);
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
it("changes the reading day at Bangkok midnight without changing the guest cookie", async () => {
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
