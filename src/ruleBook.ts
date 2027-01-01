import { z } from "zod";
import { schema, type Config } from "./config";
import { contentEdition } from "./catalog";

type Rules = Config["rules"];
type Rule = Rules[number];
const format = "DooDuang.rules.1";
const file = z.strictObject({
	format: z.literal(format),
	edition: z.enum(["K5.3", "K5.4", "K5.5", "K5.6", "K5.7", contentEdition]),
	base: z.int().nonnegative(),
	rules: schema.shape.rules,
});
export function ruleFile(rules: Rules, base: number) {
	return JSON.stringify(
		file.parse({ format, edition: contentEdition, base, rules }),
		null,
		2,
	);
}
const key = (r: Rule) =>
	JSON.stringify([
		r.system,
		r.topic,
		r.value ?? null,
		r.title,
		r.text,
		r.section,
	]);
export function reviewRules(draft: Rules, active: Rules) {
	const updates = draft.filter(
		(x) =>
			!active.some(
				(y) => x.id === y.id && key(x) === key(y) && x.verified === y.verified,
			),
	);
	const removed = active.filter((x) => !draft.some((y) => x.id === y.id));
	const overlaps: { a: Rule; b: Rule; duplicate: boolean }[] = [];
	for (const [i, a] of draft.entries())
		for (const b of draft.slice(i + 1)) {
			if (a.system !== b.system) continue;
			if (
				a.system !== "glossary" &&
				a.topic !== b.topic &&
				a.topic !== "all" &&
				b.topic !== "all"
			)
				continue;
			if (a.value !== undefined && b.value !== undefined && a.value !== b.value)
				continue;
			overlaps.push({
				a,
				b,
				duplicate: a.text.trim().normalize() === b.text.trim().normalize(),
			});
		}
	return { updates, removed, overlaps };
}
export function previewRules(text: string, current: Rules) {
	if (new TextEncoder().encode(text).length > 128000)
		throw Error("ไฟล์ใหญ่เกินกำหนด");
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		throw Error("อ่านไฟล์ไม่ได้ กรุณาเลือกไฟล์คลังคำอ่านที่ส่งออกจาก DooDuang");
	}
	const parsed = file.safeParse(data);
	if (!parsed.success)
		throw Error("รูปแบบ ข้อมูล หรือฉบับคลังไม่ตรงกับระบบนี้ กรุณาตรวจไฟล์ต้นทาง");
	const incoming = parsed.data;
	const added: Rules = [];
	for (const x of incoming.rules) {
		const existing = current.find((y) => y.id === x.id);
		if (existing) {
			if (key(x) !== key(existing))
				throw Error("พบรหัสเดิมที่เนื้อหาต่างกันในเรื่อง " + x.title + " ระบบจะไม่เขียนทับ");
			continue;
		}
		added.push({ ...x, verified: false });
	}
	const merged = [...current, ...added];
	if (merged.length > 60) throw Error("เมื่อนำเข้าจะมีคำอ่านเกิน 60 รายการ");
	return {
		edition: incoming.edition,
		base: incoming.base,
		added,
		merged,
		skipped: incoming.rules.length - added.length,
	};
}
