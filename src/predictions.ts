import type { RequestData } from "./config";
import { cups } from "./predictions/cups";
import { edited, type Readings } from "./predictions/edited";
import { major } from "./predictions/major";
import { pentacles } from "./predictions/pentacles";
import { swords } from "./predictions/swords";
import { wands } from "./predictions/wands";

type Tone = 1 | 0 | -1;
type Row = [Tone, string, string, string, string, string, string, string, string];
export type Suit = Record<string, [Row, Row]>;
export const predictions: Suit = {
	...major,
	...wands,
	...cups,
	...swords,
	...pentacles,
};
export const positions = ["ช่วงนี้", "กำลังจะเข้ามา", "ปลายทาง"] as const;
const column = { today: 2, work: 3, love: 4, money: 5, choice: 6 } as const;
const order = Object.keys(predictions);
// The three windows never overlap, so the dates always read from left to right.
const windows = [
	[1, 7],
	[8, 23],
	[31, 60],
];

/** The site's own rule, not Waite's: the card's place in the deck picks a day inside the position's window. */
export function when(card: string, position: number, day: string) {
	const [start, length] = windows[position];
	const date = new Date(day + "T00:00:00Z");
	date.setUTCDate(date.getUTCDate() + start + (order.indexOf(card) % length));
	const month = date.toLocaleDateString("th-TH", {
			month: "long",
			timeZone: "UTC",
		}),
		n = date.getUTCDate();
	return position < 2
		? "วันที่ " + n + " " + month
		: (n < 11 ? "ต้นเดือน" : n < 21 ? "กลางเดือน" : "ปลายเดือน") + month;
}
export function predict(
	card: string,
	reversed: boolean,
	topic: RequestData["topic"],
	position: number,
	day: string,
	edits?: Readings,
) {
	const side = Number(reversed);
	const row = edited(predictions[card][side], card + "/" + side, edits);
	const date = when(card, position, day);
	return {
		tone: row[0],
		gist: row[1],
		date,
		text: row[column[topic]].replace("{d}", date),
		watch: row[7],
		act: row[8],
	};
}
// Index is the tone of the first card, then the last one. The middle card only says how the road feels.
const arcs = [
	[
		"ช่วงนี้หนัก และยังต้องระวังไปถึงปลายทาง",
		"ช่วงนี้หนัก แล้วจะค่อย ๆ เบาลง",
		"ช่วงนี้หนัก แต่ปลายทางสวย",
	],
	[
		"ช่วงนี้ยังก้ำกึ่ง และต้องระวังตอนท้าย",
		"เรื่องจะค่อย ๆ เดิน ไม่หวือหวา",
		"ช่วงนี้ยังก้ำกึ่ง แล้วจะลงเอยด้วยดี",
	],
	[
		"เริ่มสวย แต่อย่าประมาทตอนท้าย",
		"เริ่มสวย แล้วจะเข้าที่ของมัน",
		"ทางเปิดตั้งแต่ต้นจนปลายทาง",
	],
];
export function overall(tones: number[]) {
	return arcs[tones[0] + 1][tones[2] + 1];
}
