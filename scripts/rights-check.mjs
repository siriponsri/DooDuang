import { localLogin } from "./test-credential.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:18763";
const credentials = await localLogin(
	JSON.parse(readFileSync(".local/qa.json")),
);
const headers = { origin: base, "content-type": "application/json" };
async function send(url, x) {
	return fetch(
		base + "/api/" + url,
		x ? { method: "POST", headers, body: JSON.stringify(x) } : { headers },
	);
}
const login = await send("login", credentials);
assert.equal(login.status, 200);
headers.cookie = login.headers.get("set-cookie").split(";")[0];
const state = async () => await (await send("admin/state")).json();
let s = await state();
headers["x-csrf"] = s.csrf;
const change = (action, body, extra = {}) =>
	send("admin/change", { action, generation: s.generation, body, ...extra });
const body = structuredClone(s.active);
body.rules.push({
	id: "km-test",
	title: "ตัวอย่าง",
	text: "ลองฟังตัวเองดู",
	section: "ฉบับทดลอง " + Date.now(),
	source: "DD-ORIGINAL",
	rights: "original",
	verified: true,
	system: "thai",
	topic: "all",
});
assert.equal((await change("save", body)).status, 200);
s = await state();
assert.equal((await change("test")).status, 400);
assert.equal(
	(await change("approve", undefined, { password: credentials.password }))
		.status,
	403,
);
assert.equal(
	(
		await change("approve", undefined, {
			statement:
				"ข้าพเจ้ารับรองว่าเขียนข้อความและสำรับนี้เอง มีสิทธิ์เผยแพร่ และได้ระบุแหล่งที่มาตรงตามจริง",
			password: credentials.password,
		})
	).status,
	200,
);
assert.equal((await change("test")).status, 200);
body.rules[0].text = "ข้อความที่แก้ไข";
assert.equal((await change("save", body)).status, 200);
s = await state();
assert.equal((await change("test")).status, 400);
assert.equal((await change("save", s.active)).status, 200);
assert.equal((await send("admin/logout", {})).status, 200);
console.log(
	"PASS rights attestation, password gate and changed content rejection",
);
