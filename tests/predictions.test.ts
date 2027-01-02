import { describe, expect, it } from "vitest";
import { decks } from "../src/cards";
import { overall, predict, predictions, when } from "../src/predictions";
import { yearAhead, yearRows } from "../src/predictions/year";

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
		const banned =
			/ตาย|เสียชีวิต|ป่วย|โรค|ผ่าตัด|อุบัติเหตุ|คดี|ฟ้อง|ศาล|หุ้น|คริปโต|ลงทุน|หวย|ลอตเตอรี่|ตั้งครรภ์|ตั้งท้อง|นอกใจ|มีชู้|กิ๊ก/;
		expect(all.filter(({ text }) => banned.test(text.replaceAll("โชคดี", "")))).toEqual([]);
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
