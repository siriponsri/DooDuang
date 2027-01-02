import { spread } from "./spread";
import { workshop, isEditor, labRequest } from "./workshop";
import {
	candidate,
	checkLocalPaths,
	testedScope,
	testPrefix,
	workflows,
} from "./release";
import { purge, sessionSQL, dayKey, draftLimit, ownerStatement } from "./policy";
import { Hono, type Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { decks, draw, type Card } from "./cards";
import {
	input,
	defaults,
	quota,
	schema,
	provider,
	type Config,
	providers,
	makeStep,
} from "./config";
import { run, spend, valid, status, type Env } from "./pipeline";
type Bindings = {
	Bindings: Env;
	Variables: {
		admin: string;
		email: string;
		csrf: string;
		signingKey?: CryptoKey;
	};
};
type C = Context<Bindings>;
const app = new Hono<Bindings>();
const enc = new TextEncoder();
function random() {
	return hex(crypto.getRandomValues(new Uint8Array(32)));
}
function hex(bytes: Uint8Array) {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
async function mac(c: C, data: string) {
	// Reuse only within this request, including when the Worker isolate handles other tenants.
	let key = c.get("signingKey");
	if (!key) {
		key = await crypto.subtle.importKey(
			"raw",
			enc.encode(c.env.SESSION_SECRET),
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["sign"],
		);
		c.set("signingKey", key);
	}
	return hex(
		new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))),
	);
}
function equal(a: string, b: string) {
	return (
		a.length === b.length &&
		(
			crypto.subtle as SubtleCrypto & {
				timingSafeEqual: (a: Uint8Array, b: Uint8Array) => boolean;
			}
		).timingSafeEqual(enc.encode(a), enc.encode(b))
	);
}
const cookie = {
	httpOnly: true,
	secure: true,
	sameSite: "Strict" as const,
	path: "/",
};

const err = (c: C, code: string, n: 400 | 401 | 403 | 409 | 429 | 503 = 400) =>
	c.json({ error: code }, n);
async function guest(c: C, create = false) {
	const [id, sig] = (getCookie(c, "__Host-guest") ?? "").split(".");
	if (
		id &&
		/^[a-f0-9]{64}$/.test(id) &&
		sig &&
		/^[a-f0-9]{64}$/.test(sig) &&
		equal(await mac(c, "cookie" + id), sig)
	)
		return id;
	if (!create) return "";
	const raw = random();
	setCookie(c, "__Host-guest", raw + "." + (await mac(c, "cookie" + raw)), {
		...cookie,
		maxAge: 172800,
	});
	return raw;
}
type State = {
	generation: number;
	active: number;
	draft: string | null;
	tested: string | null;
};
async function state(db: D1Database) {
	return (await db.prepare("SELECT * FROM state WHERE id=1").first<State>())!;
}
async function version(db: D1Database, id: number): Promise<Config> {
	if (!id) return defaults;
	const raw = await db
		.prepare("SELECT body FROM revisions WHERE id=?")
		.bind(id)
		.first<string>("body");
	return decodeRevision(id, raw);
}
// Drafts and revisions saved before predictions were editable have no readings.
function parseConfig(raw: string): Config {
	return { readings: {}, ...JSON.parse(raw) };
}
function decodeRevision(id: number, raw: string | null) {
	if (!id) return defaults;
	if (!raw) throw Error("version");
	const config = parseConfig(raw);
	config.limits = schema.shape.limits.parse(config.limits);
	return config;
}
// Public routes never need the unpublished draft or its approval state.
async function published(db: D1Database) {
	const row = await db
		.prepare(
			"SELECT s.active,r.body FROM state s LEFT JOIN revisions r ON r.id=s.active WHERE s.id=1",
		)
		.first<{ active: number; body: string | null }>();
	if (!row) throw Error("state");
	return { active: row.active, cfg: decodeRevision(row.active, row.body) };
}
function limitKey(c: C, kind: string) {
	return mac(
		c,
		kind + dayKey() + ":" + (c.req.header("cf-connecting-ip") ?? "local"),
	);
}
async function limited(c: C, kind: string, max: number) {
	return !(await spend(c.env.DB, await limitKey(c, kind), max, 172800000));
}
app.onError((_e, c) => err(c, "unavailable", 503));
app.use("*", async (c, next) => {
	c.header("Cache-Control", "no-store");
	c.header("X-Content-Type-Options", "nosniff");
	if (!c.env.SESSION_SECRET || c.env.SESSION_SECRET.length < 32)
		return err(c, "setup", 503);
	if (
		c.req.method !== "GET" &&
		(c.req.header("Origin") !== new URL(c.req.url).origin ||
			!c.req.header("content-type")?.startsWith("application/json"))
	)
		return err(c, "origin", 403);
	await next();
});
const maxBody = (maxSize: number) =>
	bodyLimit({ maxSize, onError: (c) => err(c, "size") });
const smallBody = maxBody(58000);
// A draft is larger, so its own limit applies once the owner is known.
app.use("*", (c, next) =>
	c.req.path === "/api/admin/change" ? next() : smallBody(c, next),
);
app.get("/api/health", async (c) =>
	c.json({
		ok: !!(await c.env.DB.prepare("SELECT 1 FROM state WHERE id=1").first()),
		revision: c.env.RELEASE ?? "local",
		day: dayKey(),
	}),
);
app.get("/api/today", async (c) => {
	const db = c.env.DB,
		day = dayKey(),
		id = await guest(c, true),
		g = await mac(c, day + id);
	const { cfg } = await published(db);
	const row = await db
		.prepare(
			"SELECT count(*) FILTER (WHERE mode='general') used, count(*) FILTER (WHERE mode='overview') overviewUsed FROM requests WHERE guest=? AND day=?",
		)
		.bind(g, day)
		.first<{ overviewUsed: number; used: number }>();
	return c.json({
		day,
		overviewUsed: row?.overviewUsed ?? 0,
		used: row?.used ?? 0,
		general: quota(cfg, day),
		custom: !!cfg.custom.length,
		notice: cfg.notice,
		blocked: cfg.blocked,
		ai: [...cfg.single, ...cfg.general, ...cfg.overview].some(
			(step) =>
				step.enabled &&
				step.provider !== "template" &&
				status(c.env, step.provider).allowed,
		),
		glossary: cfg.rules.filter((r) => r.system === "glossary"),
		swatches: cfg.swatches,
	});
});
type Saved = {
	guest: string;
	digest: string;
	revision: number;
	draw: string;
	choice: number | null;
	created: number;
	trace: string | null;
};
const reserveSQL = `INSERT INTO requests(id,guest,day,mode,digest,revision,draw,created,expires)
 SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM requests WHERE guest=? AND day=? AND mode=?)<? ON CONFLICT(id) DO NOTHING RETURNING id`;
app.post("/api/read", async (c) => {
	const db = c.env.DB,
		day = dayKey(),
		id = await guest(c);
	if (!id) return err(c, "cookie", 401);
	const parsed = input.safeParse(await c.req.json().catch(() => null));
	if (!parsed.success) return err(c, "input");
	const q = parsed.data;
	if (q.day !== day) return err(c, "day", 409);
	const g = await mac(c, day + id),
		digest = await mac(c, g + JSON.stringify(q));
	const find = () =>
		db
			.prepare(
				"SELECT guest,digest,revision,draw,choice,created,trace FROM requests WHERE id=?",
			)
			.bind(q.id)
			.first<Saved>();
	// Only the winner of a conditional completion increments the day's counters.
	// Both the normal pipeline and a late retry use the same transaction.
	const finish = async (choice: number, trace: string, fallback: boolean) => {
		const [done] = await db.batch<Saved>([
			db
				.prepare(
					"UPDATE requests SET choice=?,trace=? WHERE id=? AND choice IS NULL RETURNING guest,digest,revision,draw,choice,created,trace",
				)
				.bind(choice, trace, q.id),
			db
				.prepare(
					"INSERT INTO metrics(day,total,fallback) SELECT ?,1,? WHERE changes()=1 ON CONFLICT(day) DO UPDATE SET total=total+1,fallback=fallback+excluded.fallback",
				)
				.bind(day, Number(fallback)),
		]);
		return done.results[0] ?? (await find());
	};
	let snapshot: Awaited<ReturnType<typeof published>> | undefined;
	let row = await find();
	if (!row) {
		if (
			(await limited(c, "read", 80)) ||
			!(await spend(db, "total:" + day, 1800, 172800000))
		)
			return err(c, "busy", 429);
		snapshot = await published(db);
		const { cfg, active } = snapshot;
		const deck = q.deck === "custom" ? cfg.custom : decks[q.deck];
		if (q.deck && !deck?.length) return err(c, "deck");
		const cards = q.picks
			? await spread(q.picks, (label) =>
					mac(c, "spread/v2/" + g + "/" + q.id + "/" + label),
				)
			: q.deck
				? draw(deck, q.count, q.deck === "tarot").map((x) => [x.id, x.reversed])
				: [];
		const now = Date.now();
		const won = await db
			.prepare(reserveSQL)
			.bind(
				q.id,
				g,
				day,
				q.mode,
				digest,
				active,
				JSON.stringify(cards),
				now,
				now + 172800000,
				g,
				day,
				q.mode,
				q.mode === "overview" ? 1 : quota(cfg, day),
			)
			.first();
		if (won) {
			const steps =
				q.mode === "overview"
					? cfg.overview
					: q.picks || (q.deck && q.system !== "cards")
						? cfg.general
						: cfg.single;
			const out = await run(c.env, cfg, steps, q).catch(() => ({
				choice: 0,
				trace: [],
			}));
			row = await finish(
				out.choice,
				JSON.stringify(out.trace),
				!out.trace.length ||
					out.trace.some((t) => !["valid", "template"].includes(t.status)),
			);
		} else row = await find();
		if (!row) return err(c, "quota", 429);
	}
	if (row.guest !== g || row.digest !== digest) return err(c, "conflict", 409);
	if (row.choice === null) {
		if (Date.now() - row.created < 15000) return err(c, "pending", 409);
		row = await finish(0, "[]", true);
		if (!row || row.choice === null) return err(c, "pending", 409);
	}
	const cfg =
		snapshot?.active === row.revision
			? snapshot.cfg
			: await version(db, row.revision);
	const cards = (JSON.parse(row.draw) as [string, boolean][]).map(
		([card, reversed]) => {
			const deck = q.deck;
			const a = (deck === "custom" ? cfg.custom : decks[deck]).find(
				(x) => x.id === card,
			) as Card;
			return { ...a, reversed };
		},
	);
	return c.json({
		id: q.id,
		swatches: cfg.swatches,
		version: row.revision,
		cards,
		choice: row.choice,
		ai: JSON.parse(row.trace ?? "[]").some(
			(v: { status: string }) => v.status === "valid",
		),
		rules: cfg.rules.filter(
			(r) =>
				(r.topic === q.topic || r.topic === "all") &&
				(r.value === undefined ||
					(r.system !== "glossary" &&
						r.system !== "cards" &&
						r.value === q.facts[r.system])) &&
				(r.system in q.facts || (r.system === "cards" && q.deck)),
		),
		readings: Object.fromEntries(
			Object.entries(cfg.readings).filter(([key]) =>
				q.mode === "overview"
					? key.startsWith("year/")
					: cards.some((x) => key.startsWith(x.id + "/" + Number(x.reversed) + "/")),
			),
		),
		credit: cfg.credit,
		offset: cfg.digitOffset,
	});
});
const feedbackInput = z.strictObject({
	id: z.uuid(),
	value: z.union([z.literal(1), z.literal(-1)]),
});
app.post("/api/feedback", async (c) => {
	const q = feedbackInput.safeParse(await c.req.json().catch(() => null));
	if (!q.success) return err(c, "input");
	const day = dayKey(),
		guestID = await guest(c);
	if (!guestID) return err(c, "cookie", 401);
	const key = await mac(c, day + guestID);
	const [saved] = await c.env.DB.batch([
		c.env.DB.prepare(
			"UPDATE requests SET feedback=? WHERE guest=? AND day=? AND id=? AND choice IS NOT NULL AND feedback IS NULL",
		).bind(q.data.value, key, day, q.data.id),
		c.env.DB.prepare(
			"INSERT INTO metrics(day,helpful,other) SELECT ?,?,? WHERE changes()=1 ON CONFLICT(day) DO UPDATE SET helpful=helpful+excluded.helpful,other=other+excluded.other",
		).bind(day, Number(q.data.value === 1), Number(q.data.value === -1)),
	]);
	if (!saved.meta.changes) return err(c, "conflict", 409);
	return c.json({ ok: true });
});
app.post("/api/salt", async (c) => {
	if (await limited(c, "salt:" + Math.floor(Date.now() / 600000), 30))
		return err(c, "busy", 429);
	const q = z
		.strictObject({ email: z.email().max(200) })
		.safeParse(await c.req.json().catch(() => null));
	if (!q.success) return err(c, "login", 401);
	const fallback = await mac(c, "salt:" + q.data.email);
	const salt = await c.env.DB.prepare(
		"SELECT salt FROM admin_users WHERE email=? AND enabled=1",
	)
		.bind(q.data.email)
		.first<string>("salt");
	return c.json({ salt: salt ?? fallback });
});
const login = z.strictObject({
	email: z.email().max(200),
	password: z.string().regex(/^[a-f0-9]{64}$/),
});
async function verify(c: C, body: unknown) {
	const attempt = await limitKey(c, "login:" + Math.floor(Date.now() / 600000));
	if (!(await spend(c.env.DB, attempt, 10, 172800000))) return false;
	const info = login.safeParse(body);
	if (!info.success) return false;
	const { email, password } = info.data;
	const user = await c.env.DB.prepare(
		"SELECT salt,verifier FROM admin_users WHERE email=? AND enabled=1",
	)
		.bind(email)
		.first<{ salt: string; verifier: string }>();
	const bytes = await crypto.subtle.digest(
		"SHA-256",
		enc.encode("DD1:" + (user?.salt ?? random()) + ":" + password),
	);
	if (!user || !equal("v1:" + hex(new Uint8Array(bytes)), user.verifier))
		return false;
	// Only wrong passwords count, so the owner can publish as often as they need.
	await c.env.DB.prepare("UPDATE limits SET n=n-1 WHERE k=? AND n>0")
		.bind(attempt)
		.run();
	return email;
}
app.post("/api/login", async (c) => {
	const email = await verify(c, await c.req.json());
	if (!email) return err(c, "login", 401);
	const token = random(),
		hash = await mac(c, "session" + token);
	await c.env.DB.batch([
		c.env.DB.prepare("DELETE FROM admin_sessions WHERE email=?").bind(email),
		c.env.DB.prepare("INSERT INTO admin_sessions VALUES(?,?,?,?)").bind(
			hash,
			email,
			Date.now() + 3600000,
			random(),
		),
	]);
	setCookie(c, "__Host-admin", token, { ...cookie, maxAge: 3600 });
	return c.json({ ok: true });
});
app.use("/api/admin/*", async (c, next) => {
	const token = getCookie(c, "__Host-admin");
	if (!token) return err(c, "login", 401);
	const hash = await mac(c, "session" + token);
	const a = await c.env.DB.prepare(sessionSQL)
		.bind(hash, Date.now())
		.first<{ email: string; csrf: string }>();
	if (!a) return err(c, "login", 401);
	if (c.req.method !== "GET" && a.csrf !== c.req.header("X-CSRF"))
		return err(c, "csrf", 403);
	c.set("email", a.email);
	c.set("admin", hash);
	c.set("csrf", a.csrf);
	await next();
});
app.use("/api/admin/change", maxBody(draftLimit));
app.post("/api/admin/logout", async (c) => {
	await c.env.DB.prepare("DELETE FROM admin_sessions WHERE id=?")
		.bind(c.get("admin"))
		.run();
	setCookie(c, "__Host-admin", "", { ...cookie, maxAge: 0 });
	return c.json({ ok: true });
});
app.get("/api/admin/state", async (c) => {
	const db = c.env.DB,
		s = await state(db),
		active = await version(db, s.active);
	const list = async (sql: string) => (await db.prepare(sql).all()).results;
	const scope = testedScope(s.tested, c.env.RELEASE ?? "local", Date.now());
	return c.json({
		typhoonLab: await isEditor(c.env, c.get("email")),
		csrf: c.get("csrf"),
		email: c.get("email"),
		generation: s.generation,
		id: s.active,
		active,
		draft: s.draft ? parseConfig(s.draft) : active,
		tested: scope !== null,
		testedScope: scope,
		history: [
			...(await list(
				"SELECT id,created,author FROM revisions ORDER BY id DESC LIMIT 40",
			)),
			{ id: 0, created: 0, author: "DooDuang" },
		],
		metrics: await list("SELECT * FROM metrics ORDER BY day DESC LIMIT 30"),
		logs: await list(
			"SELECT id,trace,revision,created FROM requests ORDER BY created DESC LIMIT 30",
		),
		routes: provider.options.map((id) => ({ id, ...status(c.env, id) })),
		spent:
			(await db
				.prepare("SELECT n FROM limits WHERE k=?")
				.bind("ai:" + Math.floor(Date.now() / 86400000))
				.first("n")) ?? 0,
	});
});
app.get("/api/admin/version/:id", async (c) =>
	c.json(
		await version(
			c.env.DB,
			z.coerce.number().int().nonnegative().parse(c.req.param("id")),
		),
	),
);
const fixture = {
	consent: true,
	facts: { thai: 4, life: 7 },
	topic: "work",
} as const;
app.post("/api/admin/change", async (c) => {
	const db = c.env.DB,
		s = await state(db),
		email = c.get("email");
	const q = z
		.strictObject({
			action: z.enum(["save", "test", "publish", "rollback", "approve"]),
			generation: z.int(),
			statement: z.literal(ownerStatement).optional(),
			body: schema.optional(),
			password: z.string().optional(),
			target: z.int().nonnegative().optional(),
			scope: z.enum(["single", "general", "overview", "all"]).default("all"),
		})
		.safeParse(await c.req.json().catch(() => null));
	if (!q.success) return err(c, "config");
	const { generation, action, body, password, target } = q.data;
	if (generation !== s.generation) return err(c, "stale", 409);
	if (action === "save" && body) {
		if (
			body.routes.some((r, i) => r.id !== provider.options[i]) ||
			!body.routes[0].enabled
		)
			return err(c, "config");
		const r = await db
			.prepare(
				"UPDATE state SET draft=?,tested=NULL,generation=generation+1 WHERE id=1 AND generation=?",
			)
			.bind(JSON.stringify(body), generation)
			.run();
		return r.meta.changes ? c.json({ ok: true }) : err(c, "stale", 409);
	}
	const saved: Config | null =
		action === "rollback" && target !== undefined
			? await version(db, target)
			: s.draft
				? parseConfig(s.draft)
				: null;
	if (!saved) return err(c, "test");
	const scope = q.data.scope;
	const prev = await version(db, s.active);
	const checkedAt = Date.now();
	const cfg = candidate(prev, saved, scope, action === "rollback", checkedAt);
	if (!cfg) return err(c, scope === "all" ? "config" : "scope");
	if (!valid(c.env, cfg)) return err(c, "unverified");
	const prefix = testPrefix(scope, c.env.RELEASE ?? "local", checkedAt);
	const stamp =
		prefix +
		(await mac(c, JSON.stringify([prefix, s.active, generation, cfg])));
	const written = Object.keys(cfg.readings).length > 0;
	const needs = cfg.custom.length || cfg.rules.length || written;
	// Receipts from before predictions were editable stay valid while none are edited.
	const proof = await mac(
		c,
		JSON.stringify([
			cfg.custom,
			cfg.credit,
			cfg.rules,
			...(written ? [cfg.readings] : []),
		]),
	);
	if (action === "approve") {
		if (
			!needs ||
			q.data.statement !== ownerStatement ||
			(await verify(c, { email, password })) !== email
		)
			return err(c, "reauth", 403);
		await db
			.prepare("INSERT OR IGNORE INTO rights_receipts VALUES(?,?,?,?)")
			.bind(proof, email, ownerStatement, Date.now())
			.run();
		return c.json({ ok: true });
	}
	if (
		needs &&
		!(await db
			.prepare("SELECT 1 FROM rights_receipts WHERE digest=?")
			.bind(proof)
			.first())
	)
		return err(c, "rights");
	if (action === "test") {
		const local = await checkLocalPaths(c.env, cfg);
		const traces = [];
		for (const mode of workflows)
			traces.push({
				mode,
				...(await run(
					c.env,
					cfg,
					cfg[mode],
					mode === "overview"
						? fixture
						: { ...fixture, facts: mode === "single" ? {} : { thai: 4 } },
					true,
				)),
			});
		const passed =
			local.every((x) => x.passed) &&
			traces.every(
				(x) =>
					x.trace.length > 0 &&
					x.trace.every((t) => ["template", "valid"].includes(t.status)),
			);
		if (dayKey(checkedAt) !== dayKey()) return err(c, "day", 409);
		const result = await db
			.prepare("UPDATE state SET tested=? WHERE generation=?")
			.bind(passed ? stamp : null, generation)
			.run();
		if (!result.meta.changes) return err(c, "stale", 409);
		return c.json({ traces, passed, local, scope });
	}
	if (
		!["publish", "rollback"].includes(action) ||
		(action === "publish" && stamp !== s.tested) ||
		(action === "rollback" && target === undefined)
	)
		return err(c, "test");
	if ((await verify(c, { email, password })) !== email)
		return err(c, "reauth", 403);
	if (
		action === "rollback" &&
		!(await checkLocalPaths(c.env, cfg)).every((x) => x.passed)
	)
		return err(c, "test");
	const now = Date.now();
	if (dayKey(checkedAt) !== dayKey(now)) return err(c, "day", 409);
	// The tested scope can change without a generation increment in another editor.
	const required = action === "publish" ? stamp : null;
	const rs = await db.batch([
		db
			.prepare(
				"INSERT INTO revisions(body,author,created) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM state WHERE generation=? AND (? IS NULL OR tested=?))",
			)
			.bind(JSON.stringify(cfg), email, now, generation, required, required),
		db
			.prepare(
				"UPDATE state SET active=(SELECT max(id) FROM revisions),draft=?,tested=NULL,generation=generation+1 WHERE generation=? AND changes()=1",
			)
			.bind(
				scope !== "all" && s.draft
					? JSON.stringify({ ...JSON.parse(s.draft), [scope]: cfg[scope] })
					: null,
				generation,
			),
		db
			.prepare(
				"INSERT INTO audit(action,author,revision,created) SELECT ?,?,active,? FROM state WHERE changes()=1",
			)
			.bind(action, email, now),
	]);
	return rs[1].meta.changes ? c.json({ ok: true }) : err(c, "stale", 409);
});
app.post("/api/admin/typhoon", async (c) => {
	if (!(await isEditor(c.env, c.get("email"))))
		return c.json({ status: "disabled" });
	const request = labRequest.safeParse(await c.req.json().catch(() => null));
	if (!request.success) return err(c, "input");
	return c.json(await workshop(c.env, request.data));
});
app.post("/api/admin/lab", async (c) => {
	const db = c.env.DB,
		revision = (await state(db)).active,
		cfg = await version(db, revision);
	const q = z
		.strictObject({
			models: z
				.array(z.strictObject({ id: provider, model: z.string() }))
				.min(1)
				.max(4),
		})
		.safeParse(await c.req.json());
	if (
		!q.success ||
		q.data.models.some(
			(m) =>
				!providers[m.id].includes(m.model) ||
				!cfg.routes.some((r) => r.id === m.id && r.enabled),
		)
	)
		return err(c, "unverified");
	if (
		!(await spend(
			db,
			"job:" + Math.floor(Date.now() / 86400000),
			20,
			172800000,
		))
	)
		return err(c, "busy", 429);
	const results = [];
	for (const m of q.data.models)
		results.push(
			await run(
				c.env,
				cfg,
				[{ ...makeStep(), provider: m.id, model: m.model }],
				fixture,
				true,
			),
		);
	const comparisons = results.map((x) => ({
		...x,
		revision,
		style: ["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][x.choice],
		grounded:
			x.trace.length > 0 &&
			x.trace.every((t) => t.status === "valid" || t.status === "template"),
		cost: null,
	}));
	const id = crypto.randomUUID();
	await db
		.prepare("INSERT INTO lab VALUES(?,?,?,NULL)")
		.bind(id, Date.now(), JSON.stringify(comparisons))
		.run();
	return c.json({ id, results: comparisons });
});
app.post("/api/admin/rate", async (c) => {
	const q = z
		.strictObject({ id: z.uuid(), rating: z.int().min(1).max(5) })
		.parse(await c.req.json());
	await c.env.DB.prepare("UPDATE lab SET rating=? WHERE id=?")
		.bind(q.rating, q.id)
		.run();
	return c.json({ ok: true });
});
export default {
	fetch: app.fetch,
	async scheduled(_: ScheduledController, env: Env) {
		await env.DB.batch(
			purge.map((sql) => env.DB.prepare(sql).bind(Date.now())),
		);
	},
};
