import minutes from "./phase-minutes.json";
import type { Topic } from "./reflections";

export { folioMatches } from "./historical";

const phaseNames = [
	"จันทร์ดับ",
	"จันทร์ครึ่งดวงข้างขึ้น",
	"จันทร์เต็มดวง",
	"จันทร์ครึ่งดวงข้างแรม",
];
const days = new Intl.DateTimeFormat("th-TH", {
	timeZone: "Asia/Bangkok",
	month: "long",
	day: "numeric",
	year: "numeric",
});
// First event in 1901 is a full moon. These are geocentric events, not a Thai lunar day conversion.
export function lunarWindow(start: number, end: number) {
	if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
		return null;
	const i = minutes.findIndex((t) => t * 60000 >= start);
	if (i < 1) return null;
	const event = (k: number) => {
		const utMinute = minutes[k],
			quarter = (k + 2) % 4;
		return {
			id: "AE-Q." + utMinute,
			utMinute,
			quarter,
			name: phaseNames[quarter],
			date: days.format(utMinute * 60000),
		};
	};
	const within = minutes[i] * 60000 < end;
	if (within && i === minutes.length - 1) return null;
	return {
		before: event(i - 1),
		today: within ? event(i) : null,
		after: event(i + Number(within)),
	};
}

// Interpret changes as prompts for reflection. None of the prompts is a traditional prediction.
const lenses: Record<Topic, string[]> = {
	work: [
		"ช่วงที่รับงานเพิ่ม งานชิ้นไหนต้องเลื่อนออกไป ใครเป็นคนตกลงวันส่งใหม่",
		"ถ้างานหลักยังเหมือนเดิม ลองเทียบเวลาที่ต้องใช้แก้งานแต่ละรอบ ต้นเหตุอยู่ที่โจทย์หรือขั้นตอนตรวจ",
		"เมื่องานบางส่วนจบลง เวลาที่ได้คืนมาพอสำหรับงานที่ค้างอยู่ชิ้นไหน",
	],
	love: [
		"ช่วงที่ได้ใช้เวลาร่วมกันมากขึ้น เรื่องไหนที่อีกฝ่ายได้พูดจนจบโดยไม่มีใครขัด",
		"ถ้าทะเลาะกันเรื่องเดิม ลองแยกเหตุที่เริ่มคุยออกจากคำพูดที่ทำให้ต่างฝ่ายต่างหยุดฟัง",
		"ช่วงที่พบกันน้อยลง เวลาที่หายไปตรงกับภาระของใคร อย่าเพิ่งสรุปแทนอีกฝ่ายว่าความรู้สึกเปลี่ยน",
	],
	money: [
		"เมื่อรายจ่ายเพิ่ม ลองแยกของที่ซื้อครั้งเดียวออกจากค่าบริการที่จะกลับมาอีกทุกเดือน",
		"ถ้ายอดรวมเท่าเดิม ลองดูว่ารายการไหนแพงขึ้นจนต้องลดค่าใช้จ่ายส่วนอื่น",
		"ยอดจ่ายที่ลดลงมาจากการเลิกใช้จริง หรือเพียงเลื่อนวันชำระออกไป",
	],
	choice: [
		"เมื่อมีตัวเลือกเพิ่ม เงื่อนไขข้อไหนที่ทุกทางต้องผ่านก่อนค่อยเทียบข้อดี",
		"ถ้าทางเลือกยังสูสีกัน ข้อมูลเพียงข้อไหนที่จะทำให้ตัดตัวเลือกหนึ่งออกได้",
		"ถ้าเหลือทางเลือกน้อยลง ข้อไหนยังขอเวลาคิดเพิ่มได้ก่อนตอบตกลง",
	],
	today: [
		"วันที่มีหลายอย่างเข้ามาพร้อมกันทั้งวัน เรื่องไหนมีคนรอคำตอบ และเรื่องไหนรอได้ถึงพรุ่งนี้",
		"กิจวัตรที่ทำซ้ำทุกวันมีช่วงไหนที่เสียเวลาไปกับการรอมากที่สุด",
		"เมื่อมีเวลาว่างเพิ่มขึ้น งานเล็กชิ้นไหนจบได้ในคราวเดียวโดยไม่ต้องรอใคร",
	],
};
export function graphReading(
	values: number[],
	index: number,
	topic: Topic,
	age: number,
) {
	const now = values[index],
		prior = values[(index + 11) % 12];
	const trend =
		age === 1 ? "first" : now > prior ? "up" : now === prior ? "equal" : "down";
	const fact =
		age === 1
			? "ปีแรกของชีวิต ยังไม่มีปีก่อนหน้าให้เทียบ"
			: "เทียบกับอายุย่าง " +
				(age - 1) +
				" ปี ค่า" +
				(trend === "up"
					? "เพิ่มจาก " + prior + " เป็น " + now
					: trend === "down"
						? "ลดจาก " + prior + " เป็น " + now
						: "เท่าเดิมที่ " + now);
	return {
		id: "graph.compare." + topic + "." + trend,
		fact,
		text:
			age === 1
				? "เริ่มเทียบความเปลี่ยนแปลงได้ตั้งแต่อายุย่างสองปี"
				: lenses[topic][trend === "up" ? 0 : trend === "equal" ? 1 : 2],
	};
}
export function explainColumn(rows: number[][], j: number) {
	const [a, b, c, sum, fifth, sixth, seventh] = rows.map((r) => r[j]);
	const reduce = (x: number) => " นับวนจาก ๑ ถึง ๗ ได้ " + x;
	return [
		"ฐาน ๔ รวมค่าของวัน เดือน และปีในช่องนี้ " + [a, b, c].join(" + ") + " = " + sum,
		"ฐาน ๕ ใช้ผลรวม " + sum + reduce(fifth),
		"ฐาน ๖ นำ " + fifth + " มาคูณสอง" + reduce(sixth),
		"ฐาน ๗ นำ " + sixth + " มาคูณสอง" + reduce(seventh),
		"ฐาน ๘ รวมช่องแรกของฐาน ๔ ถึง ๗ ได้ " +
			rows.slice(3, 7).reduce((s, r) => s + r[0], 0) +
			reduce(rows[7][0]) +
			" แล้วเริ่มอ่านฐาน ๗ จากเลขนี้ วนไปทางขวาจนครบ",
		"ฐาน ๙ รวมช่องสุดท้ายของฐาน ๔ ถึง ๘ ได้ " +
			rows.slice(3, 8).reduce((s, r) => s + r[6], 0) +
			reduce(rows[8][6]) +
			" ใช้เป็นจุดเริ่มในฐาน ๘ แล้วกลับลำดับทั้งแถว",
	];
}
