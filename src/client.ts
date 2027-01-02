import type { Config } from "./config";
import type { Card } from "./cards";
export type Today = {
	day: string;
	overviewUsed: number;
	used: number;
	general: number;
	custom: boolean;
	notice: string;
	blocked: string[];
	ai: boolean;
	glossary: Config["rules"];
	swatches: string[];
};
export type Receipt = {
	swatches: string[];
	id: string;
	version: number;
	cards: (Card & { reversed: boolean })[];
	choice: number;
	ai: boolean;
	rules: Config["rules"];
	readings?: Config["readings"];
	credit: string;
	offset: number;
};
const errors: Record<string, string> = {
	rights: "ยืนยันสิทธิ์เนื้อหาของร่างนี้ด้วยรหัสผ่านก่อนทดสอบ",
	login: "เข้าสู่ระบบไม่ได้ โปรดตรวจอีเมลและรหัสผ่าน",
	reauth: "ยืนยันรหัสผ่านไม่สำเร็จ ถ้าเพิ่งกดเผยแพร่หลายครั้งติดกัน ให้รอ 10 นาที",
	day: "ขึ้นวันใหม่แล้ว โปรดตรวจสิทธิ์อีกครั้ง",
	quota:
		"วันนี้ใช้สิทธิ์แบบนี้ครบแล้ว ตรวจสิทธิ์อีกแบบได้ที่หน้าแรก ทั้งสองแบบเริ่มนับใหม่เที่ยงคืนเวลาไทย",
	pending: "กำลังจัดคำอ่าน ลองรับผลเดิมอีกครั้ง",
	input: "เว็บเพิ่งอัปเดต โหลดหน้านี้ใหม่แล้วลองอีกครั้ง",
	cookie: "โปรดเปิดคุกกี้ของเว็บนี้",
	config: "ตรวจขั้นตอน ช่องข้อความ และตัวแปรอีกครั้ง",
	scope: "ร่างนี้แก้การตั้งค่าที่ใช้ร่วมกัน ให้เลือกทุกขั้นตอนและการตั้งค่าแล้วทดสอบอีกครั้ง",
	unverified: "ตรวจหลักฐานความรู้หรือเลือกผู้ให้บริการที่พร้อมใช้",
	stale: "มีการแก้ไขจากอีกหน้าต่าง โหลดฉบับล่าสุดก่อน",
	test: "บันทึกและทดสอบฉบับนี้ในขอบเขตที่เลือกก่อนเผยแพร่",
	conflict: "คำขอนี้เคยใช้แล้ว",
	busy: "ระบบรับคำขอครบแล้ว ลองใหม่ภายหลัง",
};
// A transport failure can arrive after D1 has already reserved the last slot.
export class InterruptedReading extends Error {}
export async function api<T>(
	path: string,
	data?: unknown,
	csrf = "",
): Promise<T> {
	let r: Response;
	let x: T & { error: string };
	try {
		r = await fetch(
			"/api/" + path,
			data === undefined
				? {
						cache: "no-store",
						signal: path === "today" ? AbortSignal.timeout?.(30000) : undefined,
					}
				: {
						method: "POST",
						headers: { "content-type": "application/json", "X-CSRF": csrf },
						body: JSON.stringify(data),
						signal: path === "read" ? AbortSignal.timeout?.(30000) : undefined,
					},
		);
		x = (await r.json()) as T & { error: string };
	} catch {
		if (path === "read") throw new InterruptedReading("ยังไม่ได้รับรายงานจากระบบ");
		throw Error("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง");
	}
	if (path === "read" && (!x || r.status >= 500 || x.error === "pending"))
		throw new InterruptedReading(
			x?.error === "pending" ? "ระบบกำลังจัดคำอ่าน" : "ยังไม่ได้รับรายงานจากระบบ",
		);
	if (!r.ok) throw Error(errors[x.error] ?? "เชื่อมต่อไม่ได้ ลองอีกครั้งโดยใช้คำขอเดิม");
	return x;
}
const nonce = crypto.randomUUID();
export async function binding(p: unknown, id: string) {
	const raw = new TextEncoder().encode(nonce + id + JSON.stringify(p));
	return Array.from(
		new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
		(x) => x.toString(16).padStart(2, "0"),
	).join("");
}
