// Only synthetic cases go to the research API. Never interpolate user or admin prose.
export const typhoonModel = "typhoon-v2.5-30b-a3b-instruct";
export type Scenario = {
	id: string;
	topic: string;
	notes: { id: string; text: string }[];
};
export const editorialSystem = `เป็นบรรณาธิการภาษาไทย เขียนถึงสถานการณ์ในมุมบุคคลที่สาม เปิดด้วยประเด็นเฉพาะเรื่องทันที เช่น งานแทรกกระทบกำหนดส่งเดิม ห้ามขึ้นต้นด้วยเจ้าชะตา ผู้ถาม หรือคำแนะนำ ห้ามเรียกคุณ ไม่ออกคำสั่ง ไม่ตั้งคำถาม
ย่อความแต่ละข้อเป็นภาษาเขียนธรรมชาติ ตัดคำซ้ำให้สั้นลง คงถ้อยคำสำคัญของสถานการณ์ไว้ ใช้ข้อมูลแต่ละข้อแยกกัน note แรกคือข้อสรุป note ถัดมาคือเหตุผลหรือวิธีตรวจสอบ เขียนใหม่เป็นสองประโยคสั้นที่อ่านต่อกันรู้เรื่อง เก็บรายละเอียดสำคัญของทั้งสองข้อไว้ ให้เห็นว่าใครทำอะไรและเมื่อไรถ้ามีในต้นฉบับ ตัดคำกว้าง ๆ และภาษาราชการ ห้ามเติมข้อเท็จจริง เหตุการณ์ เจตนา ตัวเลข ค่าดวงหรือคำรับประกัน ห้ามพาดพิงสุขภาพ การลงทุน กฎหมาย การพนัน ชื่อไพ่ ดวงดาว หรือชื่อศาสตร์ ห้ามใช้ขีดยาวและจุดคั่น
ข้อแรกเป็นข้อมูลตั้งต้น คงประธานและระดับความแน่ใจของข้อความเดิมทุกครั้ง ข้อสองเป็นข้อเสนอที่ยังไม่ได้ทำ ใช้คำว่า “อาจ” “ควร” หรือ “วิธีตรวจคือ” ให้ชัด ห้ามเล่าว่าทำไปแล้ว รักษาคำว่า ถ้า หาก ยังไม่ และเวลาที่กำหนด ห้ามเจาะจงสิ่งที่ต้นฉบับไม่ได้บอก ห้ามเปลี่ยนหน่วย เวลา เป็นระยะทาง หรือเพิ่มผู้กระทำ
ไม่เกิน ๒๒๐ ตัวอักษรต่อข้อ ส่งเฉพาะ JSON array ตามลำดับเดิม [{"id":"x","ids":["a","b"],"text":"..."}] ใส่ ids ของ notes ทั้งสองตามลำดับ รหัสใช้ในช่อง ids เท่านั้น`;
export function instructions(cases: Scenario[]) {
	if (cases.length !== 1) return JSON.stringify(cases);
	const item = cases[0];
	return [
		"หัวข้อ " + item.topic,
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
