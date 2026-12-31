import { pbkdf2Sync } from "node:crypto";
export async function localLogin({ email, password }) {
	const base = "http://127.0.0.1:18763";
	const r = await fetch(base + "/api/salt", {
		method: "POST",
		headers: { origin: base, "content-type": "application/json" },
		body: JSON.stringify({ email }),
	});
	const { salt } = await r.json();
	return {
		email,
		password: pbkdf2Sync(password, salt, 600000, 32, "sha256").toString("hex"),
	};
}
