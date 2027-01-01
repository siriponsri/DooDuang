import { localLogin } from "./test-credential.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
const base = "http://127.0.0.1:18763";
const call = (url, data, cookie = "", csrf = "", origin = base) =>
	fetch(base + "/api/" + url, {
		method: data ? "POST" : "GET",
		headers: {
			cookie,
			origin,
			"Content-Type": "application/json",
			"X-CSRF": csrf,
		},
		body: data ? JSON.stringify(data) : undefined,
	});
const cookie = (r) => r.headers.get("set-cookie").split(";")[0];
const first = await call("today"),
	guest = cookie(first),
	{ day } = await first.json();
const q = {
	id: randomUUID(),
	mode: "general",
	day,
	deck: "tarot",
	system: "cards",
	topic: "today",
	facts: {},
	binding: "0".repeat(64),
	consent: false,
	count: 3,
};
const read = (x = {}) => call("read", { ...q, ...x }, guest);
for (const path of [
	"state",
	"version/0",
	"change",
	"lab",
	"typhoon",
	"rate",
	"logout",
]) {
	const r = await call(
		"admin/" + path,
		["state", "version/0"].includes(path) ? null : {},
	);
	assert.equal(r.status, 401, path);
}
assert.equal((await read({ question: "raw" })).status, 400);
assert.equal((await read({ day: "2000-01-01" })).status, 409);
assert.equal((await read({ deck: "" })).status, 400);
const copies = await Promise.all(Array.from({ length: 4 }, () => read()));
assert(copies.some((r) => r.status === 200));
const one = await copies.find((r) => r.status === 200).json();
assert.deepEqual(await (await read()).json(), one);
assert.equal((await read({ count: 5 })).status, 409);
const overview = () => ({
	...q,
	mode: "overview",
	facts: { thai: 1, life: 3 },
	id: randomUUID(),
});
const both = await Promise.all([read(overview()), read(overview())]);
assert.deepEqual(both.map((x) => x.status).sort(), [200, 429]);
const fresh = cookie(await call("today"));
assert.equal((await call("read", overview(), fresh)).status, 200);
assert.equal(
	(await call("read", { ...q, id: randomUUID() }, fresh)).status,
	200,
);
const balance = await (await call("today", null, fresh)).json();
assert.equal(balance.overviewUsed, 1);
assert.equal(balance.used, 1);
for (let i = 0; i < 3; i++)
	assert.equal((await read({ id: randomUUID() })).status, 200);
const last = await Promise.all(
	Array.from({ length: 4 }, () => read({ id: randomUUID() })),
);
assert.deepEqual(last.map((r) => r.status).sort(), [200, 429, 429, 429]);
assert.equal((await (await call("today", null, guest)).json()).used, 5);
console.log(
	"PASS duplicate, replay, shape, day, independent 1 + 5 in both orders, final-slot race and admin denial",
);
const rate = (owner, value = 1) => call("feedback", { id: q.id, value }, owner);
assert.equal((await rate(fresh)).status, 409);
assert.equal((await rate("")).status, 401);
const votes = await Promise.all([rate(guest), rate(guest)]);
assert.deepEqual(votes.map((x) => x.status).sort(), [200, 409]);
assert.equal((await rate(guest, -1)).status, 409);
const qa = await localLogin(JSON.parse(readFileSync(".local/qa.json")));
const login = await call("login", qa);
assert.equal(login.status, 200);
const admin = cookie(login);
const s = await (await call("admin/state", null, admin)).json();
assert(s.csrf);
const stats = s.metrics.find((m) => m.day === day);
assert.deepEqual(
	[stats.total, stats.fallback, stats.helpful, stats.other],
	[8, 0, 1, 0],
);
console.log(
	"PASS eight completed reservations, one credited vote, no duplicate or cross-guest feedback",
);

assert.equal((await call("admin/logout", {}, admin)).status, 403);
assert.equal(
	(await call("admin/logout", {}, admin, s.csrf, "https://invalid.example"))
		.status,
	403,
);
const save = () =>
	call(
		"admin/change",
		{ action: "save", body: s.active, generation: s.generation },
		admin,
		s.csrf,
	);
s.active.general[0].prompt = "{{unknown}}";
assert.equal((await save()).status, 400);
assert.equal((await call("admin/logout", {}, admin, s.csrf)).status, 200);
assert.equal((await call("admin/state", null, admin)).status, 401);
console.log("PASS CSRF, origin, invalid prompt, logout");
