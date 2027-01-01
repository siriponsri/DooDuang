import { signs, thai, life } from "./engines";

type Note = {
	id: string;
	fact: string;
	text: string;
	rule: string;
	source: string;
};

/** Original reflections; sources identify calculated facts, not interpretations. */
export function thaiNotes(
	th: ReturnType<typeof thai> | undefined,
	gr: ReturnType<typeof life> | undefined,
	topic: string,
): Note[] {
	const notes: Note[] = [];
	const focus =
		topic === "work"
			? "เรื่องงาน"
			: topic === "love"
				? "ความสัมพันธ์"
				: topic === "money"
					? "การใช้เงิน"
					: topic === "choice"
						? "การตัดสินใจ"
						: "เรื่องที่กำลังคิด";
	const add = (
		id: string,
		fact: string,
		text: string,
		rule: string,
		source: string,
	) => notes.push({ id, fact, text, rule, source });
	const taksa = th?.taksa.find((x) => x.startsWith("อุตสาหะ "));
	if (taksa)
		add(
			"taksa-effort-v1",
			"ทักษา: " + taksa,
			"ตำแหน่งอุตสาหะชวนคิดถึง" +
				focus +
				" ว่าขั้นตอนไหนต้องลงแรงเอง และขั้นตอนไหนขอความช่วยเหลือได้",
			"taksa.0600",
			"TH-ENGINE",
		);
	if (gr?.lunar && gr.lunar !== "ไม่พบวันที่ทางจันทรคติ")
		add(
			"lunar-date-v1",
			"วันจันทรคติ: " + gr.lunar,
			"วันที่ในปฏิทินอีกระบบช่วยเตือนว่า" +
				focus +
				"มองได้หลายกรอบ ลองตั้งชื่อสิ่งที่อยากทบทวนให้ชัด",
			"seven.lunar-fifth",
			"TH-9",
		);
	for (const [index, rule, id] of [
		[3, "seven.sum-4", "seven-four-v1"],
		[8, "seven.rotate-8-9", "seven-nine-v1"],
	] as const) {
		const row = gr?.rows[index];
		if (row?.length === 7 && row.every(Number.isFinite))
			add(
				id,
				"เลข 7 ตัว ฐาน " + (index + 1) + ": " + row.join(" "),
				index === 3
					? "ฐานผลรวมชวนจัด" + focus + "เป็นส่วนย่อย แล้วดูว่ามีเรื่องใดเชื่อมกัน"
					: "ฐานที่เก้าชวนกลับมามอง" + focus + "อีกมุม ก่อนเลือกเรื่องเล็ก ๆ ที่ทำได้วันนี้",
				rule,
				"TH-9",
			);
	}
	const asc = th?.points.find(
		(p) =>
			p.name === "ลัคนา" &&
			p.house !== null &&
			Number.isInteger(p.sign) &&
			signs[p.sign],
	);
	if (asc)
		add(
			"asc-sign-v1",
			"ลัคนา: " + signs[asc.sign],
			"ใช้ลัคนาเป็นจุดตั้งต้นของแผนผัง แล้วถามตัวเองว่าอยากเริ่ม" + focus + "จากตรงไหน",
			"surya.lakkhana-whole-sign",
			"TH-ENGINE",
		);
	const house = th?.points.find(
		(p) =>
			p.name !== "ลัคนา" &&
			p.house !== null &&
			Number.isInteger(p.house) &&
			p.house >= 1 &&
			p.house <= 12,
	);
	if (house)
		add(
			"planet-house-v1",
			house.name + " อยู่เรือน " + house.house,
			"ตำแหน่งเรือนเป็นอีกจุดบนแผนผัง ลองสำรวจบริบทและคนที่เกี่ยวข้องกับ" +
				focus +
				" โดยไม่ต้องรีบสรุป",
			"surya.lakkhana-whole-sign",
			"TH-ENGINE",
		);
	const current = gr?.cycle.find((p) => p.current);
	if (current)
		add(
			"maha-current-v1",
			"มหาทักษาปัจจุบัน: " +
				current.star +
				" อายุ " +
				current.from +
				" ถึงก่อน " +
				current.to,
			"ช่วงอายุในผังชวนมอง" + focus + "ในระยะยาว ลองทบทวนสิ่งที่อยากรักษาและสิ่งที่อยากปรับ",
			"maha.birth-ruler-108",
			"TH-108",
		);
	const transit = th?.transit.find(
		(p) => p.name === "อาทิตย์" && Number.isInteger(p.sign) && signs[p.sign],
	);
	if (transit)
		add(
			"transit-sun-v1",
			"ดาวจรต้นวัน: " + transit.name + " " + signs[transit.sign],
			"ตำแหน่งจรเป็นภาพ ณ ต้นวัน ลองใช้เป็นหมุดหมายกลับมาทบทวน" +
				focus +
				" โดยไม่ถือเป็นคำทำนาย",
			"surya.transit-day-start",
			"TH-ENGINE",
		);
	const quality = th?.points.find((p) => p.standard.trim());
	if (quality)
		add(
			"planet-quality-v1",
			quality.name + ": " + quality.standard,
			"ป้ายมาตรฐานดาวเป็นข้อมูลประกอบแผนผัง ชวนแยกข้อเท็จจริงที่รู้จากความคาดหวังต่อ" + focus,
			"surya.dignities",
			"TH-ENGINE",
		);
	return notes.slice(0, 8);
}
