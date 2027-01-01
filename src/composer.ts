import { fitsVoice } from "./thaiVoice.ts";
// Only synthetic cases go to the research API. Never interpolate user or admin prose.
export const typhoonModel = "typhoon-v2.5-30b-a3b-instruct";
export type Scenario = {
	id: string;
	topic: string;
	question?: string;
	notes: { id: string; text: string }[];
};
export const editorialSystem = `ใช้ภาษาไทยแบบพี่หมอใจดีแต่พูดตรง เข้าเรื่องทันที ใช้ข้อเท็จจริงจากโน้ตเท่านั้น บอกชัดว่าควรทำอะไรหรือไม่ควรทำอะไรตามหลักฐาน ถ้าข้อมูลไม่พอห้ามฟันธง ห้ามเดาความรู้สึก อาชีพ หน้าที่ สถานะความสัมพันธ์ เหตุการณ์ หรือเวลาของผู้ถาม ไม่เกริ่น ไม่ถามย้อน ไม่ปลอบส่งท้าย
คัดข้อความแรกตามต้นฉบับ เว้นวรรคแล้วเรียบเรียงข้อที่สองเป็นข้อเสนอที่ยังไม่ได้ทำ ละสรรพนาม ห้ามใช้คำเรียกคนอ่าน
คงผู้กระทำ เวลา หน่วย เงื่อนไข ความไม่แน่ใจ และคำปฏิเสธของทั้งสองข้อ ห้ามแต่งเหตุการณ์ วันที่ ความรู้สึก เจตนา ขั้นตอน ผลลัพธ์ หรือคำรับประกัน ห้ามเติมข้อมูลสุขภาพ การลงทุน กฎหมาย การพนัน ค่าดวง ชื่อไพ่ ดาว หรือศัพท์โหราศาสตร์
ไม่เปิดด้วยนิยาม ไม่เรียกเจ้าชะตา ไม่ใช้ประโยคแปล คำนามซ้อน ถูกกระทำโดย ทำการ วิธีตรวจคือ หรือคำเชื่อมทางการซ้อนกัน ห้ามจุดท้ายประโยค ขีดยาวและจุดคั่น
ไม่เกิน ๒๒๐ ตัวอักษรต่อข้อ ส่งเฉพาะ JSON array ตามลำดับเดิม [{"id":"x","ids":["a","b"],"text":"..."}] รหัสใช้ในช่อง id และ ids เท่านั้น`;
export function instructions(cases: Scenario[]) {
	if (cases.length !== 1) return JSON.stringify(cases);
	const item = cases[0];
	return [
		JSON.stringify({
			question: item.question ?? item.topic,
			topic: item.topic,
			evidence: item.notes,
		}),
		"ประเด็นที่ต้องคงไว้ตามต้นฉบับ " + item.notes[0].text,
		"ข้อเสนอให้เรียบเรียง " + item.notes[1].text,
		"คัดประเด็นแรกตรงตัว จากนั้นเว้นวรรคแล้วเรียบเรียงเฉพาะข้อเสนอโดยคงเงื่อนไขเดิมและผู้กระทำ ห้ามเพิ่มวิธีอื่น ใส่ข้อความทั้งสองส่วนใน text แทนคำว่า เนื้อหา ส่งเฉพาะรูปแบบต่อไปนี้",
		JSON.stringify([
			{ id: item.id, ids: item.notes.map((n) => n.id), text: "เนื้อหา" },
		]),
	].join("\n");
}
export function parseDraft(
	raw: string,
	items: Scenario[],
	guard: (text: string) => string,
) {
	let result: unknown;
	try {
		result = JSON.parse(
			raw
				.trim()
				.replace(/^\x60\x60\x60(?:json)?\s*/i, "")
				.replace(/\s*\x60\x60\x60$/, ""),
		);
	} catch {
		return [];
	}
	if (!Array.isArray(result) || result.length !== items.length) return [];
	return items.map((item, i) => {
		const v = result[i];
		if (
			!v ||
			typeof v !== "object" ||
			Object.keys(v).sort().join() !== "id,ids,text" ||
			v.id !== item.id ||
			JSON.stringify(v.ids) !== JSON.stringify(item.notes.map((n) => n.id)) ||
			typeof v.text !== "string"
		)
			return null;
		const t = v.text.trim().replace(/\s+/g, " ");
		if (
			!fitsVoice(t) ||
			t.length < 24 ||
			/หรือไม่$|ไหม$|หรือเปล่า$/.test(t) ||
			/^(เจ้าชะตา|ผู้ถาม|คำแนะนำ)/.test(t) ||
			t.length > 220 ||
			/คุณ(?!ค่า|ภาพ|สมบัติ)|โอกาสดี ๆ|ใจเย็น ๆ|ใช้วิจารณญาณ|ทำใจให้สบาย|^ลอง|\?/.test(
				t,
			) ||
			!/^([ก-๎\s.,?!“”‘’()…-]+)$/u.test(t) ||
			t.includes("--") ||
			/ไว้แล้ว|อนุมัติแล้ว|ยืนยันแล้ว|เรียบร้อยแล้ว|สำเร็จแล้ว/.test(t) ||
			guard(t) ||
			/ดาว|ราศี|ลัคนา|ไพ่|(?<!เจ้า)ชะตา|ดวง|แน่นอน|ชัวร์|จะได้|จะเกิด|ชนะ|ร่ำรวย|ทำนาย|ภพ|ทักษา|ปาจื้อ|โหร|โชค|เลข|รับรอง|ตามคำสั่ง|ควรลาออก/.test(
				t,
			)
		)
			return null;
		return { id: item.id, ids: v.ids as string[], text: t };
	});
}
