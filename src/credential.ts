import { api } from "./client";
// This value is a password equivalent. Keep it in memory only and use same-origin HTTPS.
export async function credential(email: string, password: string) {
	const { salt } = await api<{ salt: string }>("salt", { email });
	const enc = new TextEncoder();
	const key = await crypto.subtle.importKey(
		"raw",
		enc.encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			hash: "SHA-256",
			iterations: 600000,
			salt: enc.encode(salt),
		},
		key,
		256,
	);
	return Array.from(new Uint8Array(bits), (b) =>
		b.toString(16).padStart(2, "0"),
	).join("");
}
