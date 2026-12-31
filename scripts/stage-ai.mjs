import { pbkdf2Sync } from "node:crypto";
import assert from "node:assert/strict";
// Only called from the account-checked synthetic staging harness.
export async function stageAI(base, { email, password }) {
	assert.match(base, /^https:\/\/dooduang-staging\.[a-z0-9-]+\.workers\.dev$/);
	assert(email.endsWith("@example.test"));
	const headers = { origin: base, "content-type": "application/json" };
	async function call(path, data) {
		const r = await fetch(base + "/api/" + path, {
			redirect: "error",
			headers,
			...(data ? { method: "POST", body: JSON.stringify(data) } : {}),
		});
		assert(r.ok, path + " HTTP " + r.status);
		if (path === "login")
			headers.cookie = r.headers.get("set-cookie").split(";")[0];
		return r.json();
	}
	const { salt } = await call("salt", { email });
	await call("login", {
		email,
		password: pbkdf2Sync(password, salt, 600000, 32, "sha256").toString("hex"),
	});
	const state = () => call("admin/state");
	const s = await state();
	headers["x-csrf"] = s.csrf;
	const body = structuredClone(s.active);
	const model = "@cf/ibm-granite/granite-4.0-h-micro";
	assert(s.routes.some((x) => x.id === "workers_ai" && x.allowed && x.present));
	assert(body.single.every((x) => x.provider === "template"));
	body.routes.find((r) => r.id === "workers_ai").enabled = true;
	Object.assign(body.single[0], {
		provider: "workers_ai",
		model,
		temperature: 0,
		timeout: 4000,
		tokens: 32,
		prompt:
			"Choose one useful reflection style for {{topic}} using {{km}}. Choose a single option.",
	});
	await call("admin/change", {
		action: "save",
		body,
		generation: s.generation,
	});
	try {
		const result = await call("admin/change", {
			action: "test",
			generation: s.generation + 1,
		});
		const t = result.traces[0].trace[0];
		console.log(
			"Synthetic staging AI",
			t.model,
			t.status,
			t.ms,
			t.tokens ?? "unknown",
			result.passed,
		);
		assert(result.passed && t.status === "valid" && t.model === model);
	} finally {
		await call("admin/change", {
			action: "save",
			body: s.draft,
			generation: s.generation + 1,
		});
		await call("admin/logout", {});
	}
}
