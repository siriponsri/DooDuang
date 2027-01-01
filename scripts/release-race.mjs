// Run only against the newly created disposable local Wrangler fixture.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { localLogin } from "./test-credential.mjs";
assert(/^qa-[a-z0-9-]{1,50}$/.test(process.env.DD_TEST_STORE ?? ""));
assert(!process.env.DD_QA_URL && !process.env.DD_LOCAL_URL);
const credentials = await localLogin(
	JSON.parse(readFileSync(".local/qa.json")),
);
const origin = "http://127.0.0.1:18763";
const headers = { origin, "content-type": "application/json" };
const request = (path, data) =>
	fetch(origin + "/api/" + path, {
		headers,
		redirect: "error",
		...(data ? { method: "POST", body: JSON.stringify(data) } : {}),
	});
const login = await request("login", credentials);
assert.equal(login.status, 200);
headers.cookie = login.headers.get("set-cookie").split(";")[0];
const state = async () => await (await request("admin/state")).json();
const start = await state();
headers["x-csrf"] = start.csrf;
assert.equal(start.id, 0, "fresh fixture only");
const change = (action, generation, params = {}) =>
	request("admin/change", { generation, action, ...params });
const race = async (f) => {
	const results = await Promise.all([f(), f()]);
	assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
};
try {
	const body = structuredClone(start.active);
	body.single[0].variant = 2;
	await race(() => change("save", start.generation, { body }));
	const draft = await state();
	assert.equal(draft.generation, start.generation + 1);
	assert.equal(
		(await change("test", draft.generation, { scope: "single" })).status,
		200,
	);
	const auth = { scope: "single", password: credentials.password };
	await race(() => change("publish", draft.generation, auth));
	const live = await state();
	assert.equal(live.generation, draft.generation + 1);
	assert.equal(live.active.single[0].variant, 2);
	assert.equal(live.history.length, start.history.length + 1);
	assert.equal(live.tested, false);
	await race(() => change("rollback", live.generation, { ...auth, target: 0 }));
	const restored = await state();
	assert.equal(restored.generation, live.generation + 1);
	assert.equal(restored.history.length, live.history.length + 1);
	assert.deepEqual(restored.active, start.active);
	console.log(
		"PASS three races with one success and one stale editor each. Exactly two new revisions and original behavior restored.",
	);
} finally {
	await request("admin/logout", {});
}
