// Only synthetic cases go to the research API. Never interpolate user or admin prose.
export const typhoonModel = "typhoon-v2.5-30b-a3b-instruct";
export type Scenario = {
	id: string;
	topic: string;
	notes: { id: string; text: string }[];
};
export const editorialSystem = `เขียนคำอ่านภาษาไทยจากมุมมองบุคคลที่สาม ใช้คำว่าเจ้าชะตาเมื่อจำเป็น อ่านง่าย ตรงประเด็น เปิดด้วยข้อสรุปที่ชัดเจน ระบุเหตุผลที่รองรับจากข้อความที่ให้ แล้วระบุสิ่งที่ทำได้จริงหนึ่งอย่าง ใช้ประโยคบอกเล่า ไม่เรียกผู้อ่านว่าคุณ ไม่ตั้งคำถาม ไม่สั่งสอน ห้ามใช้คำกลาง ๆ เช่น ทำใจให้สบาย หรือใช้วิจารณญาณ ฟันธงเฉพาะประเด็นที่มีหลักรองรับ เมื่อหลักฐานไม่พอให้ระบุข้อจำกัด ห้ามรับประกันอนาคต เดาค่าผัง เติมเหตุการณ์ ความคิดคนอื่น หรือกล่าวถึงสุขภาพ การลงทุน กฎหมาย การพนัน ชื่อบุคคล ชื่อศาสตร์ ไพ่ ดาว ตัวเลข และรหัสในเนื้อความ
แต่ละสถานการณ์เป็นเรื่องสมมติแยกกัน ใช้เฉพาะสาระจาก notes ในข้อนั้นให้ครบ เขียนไม่เกินสามประโยค รวมไม่เกิน ๒๒๐ ตัวอักษร ห้ามใช้ขีดยาวหรือจุดคั่น ส่งเฉพาะ JSON array เรียงตามโจทย์ รูปแบบ [{"id":"x","ids":["a","b"],"text":"..."}] ใช้ ids ของ notes ทุกข้อในลำดับเดิม`;
export function instructions(cases: Scenario[]) {
	return JSON.stringify(cases);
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
		const t = v.text.trim();
		if (
			t.length < 24 ||
			t.length > 220 ||
			/คุณ(?!ค่า|ภาพ|สมบัติ)|โอกาสดี ๆ|ใจเย็น ๆ|ใช้วิจารณญาณ|ทำใจให้สบาย|^ลอง|\?/.test(
				t,
			) ||
			!/^([ก-๎\s.,?!“”‘’()…-]+)$/u.test(t) ||
			t.includes("--") ||
			guard(t) ||
			/ดาว|ราศี|ลัคนา|ไพ่|(?<!เจ้า)ชะตา|ดวง|แน่นอน|ชัวร์|จะได้|จะเกิด|ชนะ|ร่ำรวย|ทำนาย|ภพ|ทักษา|ปาจื้อ|โหร|โชค|เลข|รับรอง|ตามคำสั่ง|ควรลาออก/.test(
				t,
			)
		)
			return null;
		return { id: item.id, ids: v.ids as string[], text: t };
	});
}
