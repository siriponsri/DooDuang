// Only synthetic cases go to the research API. Never interpolate user or admin prose.
export const typhoonModel = "typhoon-v2.5-30b-a3b-instruct";
export type Scenario = {
	id: string;
	topic: string;
	notes: { id: string; text: string }[];
};
export function instructions(cases: Scenario[]) {
	return (
		`คุณเป็นบรรณาธิการภาษาไทย แต่ละข้อเป็นสถานการณ์สมมติแยกกัน ใช้เฉพาะสาระจาก notes ของข้อนั้นให้ครบ เชื่อมเป็นคำชวนคิดที่ตรงกับหัวข้อ 1-2 ประโยค สั้นกว่า 220 ตัวอักษร อ่านง่าย คุยกับคุณโดยตรง ไม่อ้างชื่อศาสตร์ ค่าดวง ตัวเลข ไพ่ หรือดวงดาว ไม่บอกอนาคต ไม่ระบุชื่อบุคคล ไม่แนะนำด้านการแพทย์ การลงทุน กฎหมายหรือพนัน ห้ามเติมข้อเท็จจริง ห้ามเอ่ยรหัสในเนื้อความ ส่งเฉพาะ JSON array เรียงตามโจทย์ เช่น [{"id":"x","ids":["a","b"],"text":"..."}] โดย ids ต้องเป็น id ของ notes ทุกข้อในลำดับเดิม\n` +
		JSON.stringify(cases)
	);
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
			t.length > 300 ||
			!/^([ก-๎\s.,?!“”‘’()…–-]+)$/u.test(t) ||
			guard(t) ||
			/ดาว|ราศี|ลัคนา|ไพ่|ชะตา|ดวง|แน่นอน|ชัวร์|จะได้|จะเกิด|ชนะ|ร่ำรวย|ทำนาย|ภพ|ทักษา|ปาจื้อ|โหร|โชค|เลข|รับรอง|ตามคำสั่ง|ควรลาออก/.test(
				t,
			)
		)
			return null;
		return { id: item.id, ids: v.ids as string[], text: t };
	});
}
