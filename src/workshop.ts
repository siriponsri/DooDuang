import { editorialNotes } from "./editorial";
import { situations, type Topic } from "./reflections";
import { topics, guard } from "./catalog";
import {
	editorialSystem,
	instructions,
	typhoonModel,
	parseDraft,
	type Scenario,
} from "./composer";
import { spend, type Env } from "./pipeline";
import { z } from "zod";

export const labRequest = z
	.strictObject({
		topic: z.enum(["work", "love", "money", "choice", "today"]),
		index: z.int().min(0).max(4),
		variant: z.int().min(0).max(11),
		tone: z.enum(["warm", "short", "question"]),
	})
	.refine((q) => !!situations[q.topic][q.index]);

export function synthetic(
	topic: Topic,
	index: number,
	_variant: number,
): Scenario {
	return {
		id: "demo",
		topic: topics[topic] + " " + situations[topic][index][0],
		notes: editorialNotes(topic, index),
	};
}
export const ready = (env: Env) =>
	env.TYPHOON_LAB === "synthetic-v1" && !!env.TYPHOON_API_KEY;
// Only the owner of the API account may invoke it, even if other admins exist.
export async function isEditor(env: Env, email: string) {
	if (!ready(env) || !env.TYPHOON_EDITOR || !email) return false;
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(email.trim().toLowerCase()),
	);
	const hex = Array.from(new Uint8Array(digest), (n) =>
		n.toString(16).padStart(2, "0"),
	).join("");
	return hex === env.TYPHOON_EDITOR;
}
// A lexical floor only. The owner must check entailment and edits before any use.
const anchors: Record<Topic, string[][]> = {
	work: [
		["ย้ายทีม", "เมื่อวาน", "เทียบ"],
		["หัวหน้า", "ตำแหน่ง"],
		["ทีม", "ปัญหา", "ผล"],
		["งานด่วน", "เลื่อน", "ยืนยัน", "ก่อน"],
		["ส่งกลับ", "ตรวจ", "ส่งต่อ"],
	],
	love: [
		["ปฏิเสธ", "ตอบช้า"],
		["เหตุการณ์", "ฟัง", "ครั้งหน้า"],
		["รอ", "คุย"],
		["ว่าง", "เพื่อน"],
	],
	money: [
		["ครั้งเดียว", "ประจำ", "บริการ"],
		["แทน", "หมดโปร"],
		["เป้าหมาย", "ร่วม", "รับผิดชอบ"],
	],
	choice: [
		["ครอบครัว", "เงื่อนไข"],
		["ทดลอง", "ผล", "ลด"],
		["ตอบ", "ก่อน", "ข้อเสนอ"],
	],
	today: [
		["ยืนยัน", "รอ", "เอง"],
		["กลับ", "แจ้งเตือน"],
		["จด", "ทวน", "ใคร"],
	],
};
export function intact(
	text: string,
	first: string,
	topic: Topic,
	index: number,
) {
	const tail = text.slice(first.length + 1);
	const required = anchors[topic][index];
	return (
		text.startsWith(first + " ") &&
		tail.length >= 16 &&
		!!required &&
		required.every((word) => tail.includes(word)) &&
		!/เรียบเรียงใหม่|วิธีตรวจคือ|แก้ต้นฉบับ|ตรวจสอบอีกครั้งเพื่อความชัดเจน/.test(tail)
	);
}
export async function workshop(env: Env, q: z.infer<typeof labRequest>) {
	if (!ready(env)) return { status: "disabled" };
	const start = Date.now(),
		day = Math.floor(start / 86400000);
	if (
		!(await spend(
			env.DB,
			"ty-lab-minute:" + Math.floor(start / 60000),
			2,
			120000,
		)) ||
		!(await spend(env.DB, "ty-lab-day:" + day, 6, 172800000)) ||
		!(await spend(env.DB, "ai:" + day, 30, 172800000))
	)
		return { status: "budget" };
	const sample = synthetic(q.topic, q.index, q.variant);
	const tone = {
		warm: "พูดตรง สุภาพ ใช้ข้อมูลที่ให้เท่านั้น ไม่เกริ่นหรือคาดเดาชีวิตคนอ่าน",
		short: "ตอบสั้นไม่เกินสองบรรทัด",
		question: "ชี้เรื่องที่น่าถามต่อจากโน้ตด้วยประโยคบอกเล่า",
	}[q.tone];
	const ctl = new AbortController(),
		timeout = setTimeout(() => ctl.abort(), 55000);
	try {
		const res = await fetch("https://api.opentyphoon.ai/v1/chat/completions", {
			method: "POST",
			redirect: "manual",
			signal: ctl.signal,
			headers: {
				"Content-Type": "application/json",
				Authorization: "Bearer " + env.TYPHOON_API_KEY,
			},
			body: JSON.stringify({
				model: typhoonModel,
				messages: [
					{ role: "system", content: editorialSystem },
					{
						role: "user",
						content:
							tone +
							"\nเขียนเป็นภาษาไทยล้วน ต้องคงคำเหล่านี้ในข้อเสนอ " +
							anchors[q.topic][q.index].join(" ") +
							" ห้ามเพิ่มขั้นตอนการตรวจหรือใส่คำว่า วิธีตรวจคือ\n" +
							instructions([sample]),
					},
				],
				temperature: 0.15,
				max_tokens: 400,
			}),
		});
		if (!res.ok)
			return {
				status: res.status === 429 ? "limit" : "unavailable",
				http: res.status,
				ms: Date.now() - start,
			};
		if (!res.headers.get("content-type")?.includes("application/json"))
			return { status: "unavailable", http: res.status, stage: "format" };
		const result = (await res.json()) as {
			choices: { message: { content: string } }[];
			usage?: { total_tokens?: number };
		};
		const draft = parseDraft(
			result.choices[0].message.content,
			[sample],
			guard,
		)[0];
		if (draft && !intact(draft.text, sample.notes[0].text, q.topic, q.index))
			return { status: "rejected" };
		const n = result.usage?.total_tokens;
		return {
			status: draft ? "draft" : "rejected",
			model: typhoonModel,
			draft,
			ms: Date.now() - start,
			tokens: typeof n === "number" ? n : undefined,
		};
	} catch (e) {
		return {
			stage:
				e instanceof TypeError
					? "transport-or-shape"
					: e instanceof SyntaxError
						? "json"
						: "connection",
			status: ctl.signal.aborted ? "timeout" : "unavailable",
			ms: Date.now() - start,
		};
	} finally {
		clearTimeout(timeout);
	}
}
