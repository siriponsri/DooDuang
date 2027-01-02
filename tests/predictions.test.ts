import { describe, expect, it } from "vitest";
import { decks } from "../src/cards";
import { overall, predict, predictions, when } from "../src/predictions";
import { yearAhead, yearRow, yearRows } from "../src/predictions/year";
import { cardFields, fromForm, originals, readingError, toForm, yearFields } from "../src/readings";

const rows = Object.entries(predictions).flatMap(([id, pair]) =>
	pair.map((row, i) => ({ at: id + (i ? " กลับหัว" : ""), row })),
);
const lines = rows.flatMap(({ at, row }) =>
	row.slice(1).map((text, i) => ({ at, i, text: String(text) })),
);
const all = [
	...lines,
	...yearRows.flatMap((row, v) =>
		row.slice(1).map((text, i) => ({ at: "ปี " + (v + 1), i, text: String(text) })),
	),
];

describe("card predictions", () => {
	it("covers the 78 cards in deck order, since the order picks the date", () => {
		expect(Object.keys(predictions)).toEqual(decks.tarot.map((c) => c.id));
		expect(rows.filter(({ row }) => row.length !== 9 || row.some((x) => x === ""))).toEqual([]);
	});
	it("puts one date in every topic line and none elsewhere", () => {
		const wrong = lines.filter(
			({ i, text }) => text.split("{d}").length - 1 !== (i > 0 && i < 6 ? 1 : 0),
		);
		expect(wrong).toEqual([]);
		// A bare date reads as broken Thai: it needs a preposition right before it.
		expect(
			lines.filter(
				({ i, text }) =>
					i > 0 && i < 6 && !/(ราว|หลัง|ก่อน|ภายใน|ช่วง|ถึง|พ้น|เลย|ผ่าน|เกิน|ว่า|ให้){d}/.test(text),
			),
		).toEqual([]);
	});
	it("never repeats a line", () => {
		const seen = new Map<string, string>();
		const twice = all.filter(({ at, text }) => {
			const before = seen.has(text);
			seen.set(text, at);
			return before;
		});
		expect(twice).toEqual([]);
	});
	it("stays off health, death, court, investment, lottery, pregnancy and accusations of cheating", () => {
		// The same check guards the owner's edits, so the shipped texts must pass it too.
		expect(originals.size).toBe(all.length);
		expect([...originals].filter(([key, text]) => readingError(key, text))).toEqual([]);
		for (const word of ["ป่วย", "ฟ้อง", "หุ้นตัวนี้", "หวย", "นอกใจ"])
			expect(readingError("cups-01/0/1", "ระวังเรื่อง" + word)).toContain("ไม่ทำนาย");
		expect(readingError("cups-01/0/1", "โชคดีมหาศาลกับหุ้นส่วนคนใหม่")).toBe("");
	});
	it("keeps the spoken Thai voice", () => {
		const stiff = /เรา|ซึ่ง|ทำการ|อย่างไรก็ตาม|ดังนั้น|ทั้งนี้|พลังงาน|จักรวาล|[.·•—–]/;
		expect(all.filter(({ text }) => stiff.test(text.replace(/เราะ|ทำการบ้าน/g, "")))).toEqual([]);
	});
	it("dates the three positions in order for every card and across months", () => {
		for (const day of ["2027-01-02", "2027-01-31", "2028-02-27", "2027-12-30"])
			for (const id of Object.keys(predictions)) {
				expect(when(id, 0, day)).toMatch(/^วันที่ \d{1,2} \S+$/);
				expect(when(id, 2, day)).toMatch(/^(ต้น|กลาง|ปลาย)เดือน\S+$/);
			}
		expect(when("major-00-fool", 0, "2027-12-31")).toBe("วันที่ 1 มกราคม");
		expect(when("major-00-fool", 1, "2027-01-02")).toBe("วันที่ 10 มกราคม");
		expect(when("major-00-fool", 2, "2027-01-02")).toBe("ต้นเดือนกุมภาพันธ์");
	});
	it("puts the date into the text and sums up three tones", () => {
		const p = predict("cups-02", false, "love", 0, "2027-01-02");
		expect(p.text).toContain(p.date);
		expect(p.text).not.toContain("{d}");
		expect(overall([-1, 0, 1])).toBe("ช่วงนี้หนัก แต่ปลายทางสวย");
	});
	it("shows the owner's edits in place of the shipped lines and nowhere else", () => {
		const edits = { "cups-02/0/4": "คนที่รอจะทักมาหลัง{d}", "year/7/1": "ปีของคุณ", "year/7/2": "งานมาเดือน{m}" };
		const p = predict("cups-02", false, "love", 0, "2027-01-02", edits);
		expect(p.text).toBe("คนที่รอจะทักมาหลัง" + p.date);
		const same = (reversed: boolean, topic: "love" | "work") =>
			expect(predict("cups-02", reversed, topic, 0, "2027-01-02", edits)).toEqual(
				predict("cups-02", reversed, topic, 0, "2027-01-02"),
			);
		same(true, "love");
		same(false, "work");
		const y = yearAhead([5, 7, 12, 1, 9, 3, 3, 8, 2, 11, 6, 4], 1, 10, edits);
		expect([y.gist, y.work.text]).toEqual(["ปีของคุณ", "งานมาเดือนธันวาคม"]);
		expect(y.tone).toBe(yearRows[6][0]);
		expect(yearRow(8, edits)).toEqual(yearRows[7]);
	});
	it("refuses edits that would reach a guest broken", () => {
		const dated = "cups-02/0/4",
			year = "year/1/2";
		for (const [key, text] of [
			[dated, "ไม่มีวันที่"],
			[dated, "หลัง{d}และ{d}"],
			[dated, "หลัง{d}ในเดือน{m}"],
			[dated, "หลัง{d} <b>"],
			[year, "งานมาหลัง{d}"],
			["cups-02/0/1", "พาดหัวหลัง{d}"],
			["cups-02/0/1", "  "],
			["cups-02/0/1", "ก".repeat(241)],
			["cups-02/0/1", "ดูที่ https://example.test"],
			["cups-02/0/1", "ดูที่ example.com"],
			["cups-02/0/1", "[อ่านต่อ](//example.test)"],
			["cups-02/0/1", "ดูที่ ตัวอย่าง.ไทย"],
			["cups-02/0/1", "**อ่านต่อ**"],
			["cups-02/0/1", "1. งาน\n2. เงิน"],
			["cups-02/0/1", "1. งาน\u20282. เงิน"],
			["cups-02/0/1", "คนใกล้ตัวจะตายจาก"],
			["cups-02/0/1", "หุ้นส่วนใหญ่จะร่วง"],
			["cups-02/0/0", "1"],
			["constructor/0/1", "x"],
		])
			expect(readingError(key, text), key + text).not.toBe("");
		for (const text of ["สายตายังมองเห็นทางข้างหน้า", "นัดกันที่ศาลาริมน้ำช่วงต.ค.นี้"])
			expect(readingError("cups-02/0/1", text)).toBe("");
		expect(cardFields).toHaveLength(8);
		expect(yearFields).toHaveLength(6);
		for (const text of originals.values()) expect(fromForm(toForm(text))).toBe(text);
	});
	it("reads the next twelve months off the life graph", () => {
		for (const row of yearRows)
			expect(row.slice(2, 6).every((t) => String(t).split("เดือน{m}").length === 2)).toBe(true);
		const y = yearAhead([5, 7, 12, 1, 9, 3, 3, 8, 2, 11, 6, 4], 1, 10);
		expect(y.months[0]).toEqual({ value: 7, name: "พฤศจิกายน" });
		expect(y.work.month).toBe("ธันวาคม");
		expect(y.watch.month).toBe("มกราคม");
		expect(y.gist).toBe(yearRows[6][1]);
		expect(y.work.text + y.money.text + y.love.text + y.watch.text).not.toContain("{");
	});
});
