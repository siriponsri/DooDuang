import type { life, thai } from "./engines";
import type { Topic } from "./reflections";
// Source labels identify positions only. All interpretive questions are original.
const stars = [
	"",
	"อาทิตย์",
	"จันทร์",
	"อังคาร",
	"พุธ",
	"พฤหัสบดี",
	"ศุกร์",
	"เสาร์",
	"ราหู",
];
const askStar = [
	"",
	"ลองบอกสิ่งที่คุณต้องการด้วยคำของตัวเอง ก่อนฟังความเห็นของคนอื่น",
	"ลองสังเกตว่าเรื่องนี้ทำให้คุณสบายใจหรือรู้สึกว่าต้องคอยระวังตัว",
	"แยกเรื่องที่ลงมือได้วันนี้ออกจากเรื่องที่ต้องรอคนอื่นตัดสินใจ",
	"เช็กว่าคำเดียวกันมีความหมายตรงกันสำหรับทุกฝ่ายหรือยัง",
	"ลองถามคนที่เคยผ่านสถานการณ์คล้ายกันว่าเขาอยากรู้อะไรตั้งแต่แรก",
	"ชั่งน้ำหนักความพอใจในแต่ละวันควบคู่กับผลที่หวังไว้",
	"เผื่อเวลาให้สิ่งที่ต้องอาศัยความต่อเนื่อง แล้วกำหนดวันกลับมาทบทวน",
	"ลองหาข้อมูลที่ขัดกับความเชื่อเดิมก่อนเลือกทางที่ดูน่าสนใจที่สุด",
];
const columns = [
	["อาตมะ", "ทาสา", "โชค", "สมบัติ", "โจร", "อุบาทว์", "อุปถัมภ์"],
	["อัตตะ", "สักกะ", "ญาติ", "ธนัง", "เคหัง", "นาวัง", "ภริยัง"],
];
const links: Record<Topic, [string, string, number, number, string]> = {
	work: [
		"อุตสาหะ",
		"มนตรี",
		1,
		1,
		"งานที่ใช้แรงมากที่สุดตรงกับผลงานที่อยากให้คนจดจำหรือเปล่า",
	],
	love: [
		"บริวาร",
		"ศรี",
		6,
		6,
		"คุณอยากให้อีกฝ่ายช่วยเรื่องไหน และอยากทำอะไรด้วยกันมากขึ้น",
	],
	money: ["มูละ", "บริวาร", 3, 3, "ของที่มีอยู่ช่วยลดรายจ่ายประจำส่วนไหนได้บ้าง"],
	choice: [
		"เดช",
		"มนตรี",
		0,
		2,
		"เมื่อฟังความเห็นของครอบครัวแล้ว มีส่วนไหนที่คุณอยากตัดสินใจเอง",
	],
	today: [
		"ศรี",
		"อุตสาหะ",
		2,
		5,
		"ถ้าวันนี้มีนัดนอกบ้าน ลองเผื่อเวลาให้โอกาสที่ไม่ได้วางแผนไว้",
	],
};
export function thaiFocus(
	th: ReturnType<typeof thai> | null,
	gr: ReturnType<typeof life> | null,
	topic: Topic,
) {
	const [lead, other, c, d, question] = links[topic];
	const result = [];
	for (const k of [lead, other]) {
		const n = Number(
			th?.taksa.find((t) => t.startsWith(k + " "))?.split(" ")[1],
		);
		if (!stars[n]) continue;
		result.push({
			id: "wheel." + k + "." + n,
			fact: k + "ตรงกับดาว" + stars[n] + " (" + n + ")",
			text: askStar[n],
			rule: "taksa.0600",
			source: "TH-ENGINE",
			anchor: "TH-WHEEL",
			url: "https://www.goosiam.com/th/thai-astrology/taksa-wheel",
		});
	}
	if (gr?.rows[7] && gr.rows[8]) {
		result.push({
			id: "pair." + topic,
			fact:
				"ฐาน 8 ช่อง" +
				columns[0][c] +
				" ได้ " +
				gr.rows[7][c] +
				" และฐาน 9 ช่อง" +
				columns[1][d] +
				" ได้ " +
				gr.rows[8][d],
			text: question,
			rule: "seven.rotate-8-9",
			source: "TH-9",
			anchor: "TH-89",
			url: "https://www.goosiam.com/th/articles/seven-digit-9-base-guide",
		});
	}
	return result;
}
