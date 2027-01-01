import { it, expect } from "vitest";
import {
	normalize,
	thaiChart,
	thai,
	bazi,
	graph,
	bases,
	periods,
	life,
	western,
	positions,
	symbol,
	provinces,
	type Profile,
} from "../src/engines";
const p: Profile = {
	date: "1990-05-15",
	time: "08:30",
	certainty: "exact",
	era: "CE",
	zone: "Asia/Bangkok",
	province: "TH-50",
	dawn: true,
	yun: "",
};
const n = (q: Partial<Profile> = {}) => normalize({ ...p, ...q }, "2026-12-31");
it.each([
	["2000-01-01", "12:00", 280.071592, 219.811027],
	["2005-12-23", "08:37", 271.316866, 173.132328],
	["2022-08-28", "01:50", 154.485003, 159.529208],
	["1999-07-21", "16:00", 118.181083, 219.269132],
	["1960-12-17", "12:00", 265.270193, 247.914157],
] as const)("JPL DE421 %s", (date, time, s, m) => {
	const [a, b] = positions(n({ date, time }).instant!);
	expect(Math.abs(a.longitude - s)).toBeLessThan(0.02);
	expect(Math.abs(b.longitude - m)).toBeLessThan(0.02);
});
it.each([
	["2005-12-23", "08:37", "乙酉 戊子 辛巳 壬辰"],
	["2022-08-28", "01:50", "壬寅 戊申 癸丑 癸丑"],
	["1988-02-15", "23:30", "戊辰 甲寅 庚子 戊子"],
	["1999-07-21", "16:00", "己卯 辛未 甲戌 壬申"],
	["1960-12-17", "12:00", "庚子 戊子 己卯 庚午"],
])("Four pillars %s", (date, time, expected) =>
	expect(
		bazi(n({ date, time }), "")
			.rows.map((r) => r[0])
			.join(" "),
	).toBe(expected),
);
it.each([
	["2024-02-03", "癸卯"],
	["2024-02-05", "甲辰"],
])("Li Chun %s", (date, e) => expect(bazi(n({ date }), "").rows[0][0]).toBe(e));
it("Thai provinces", () => expect(provinces).toHaveLength(77));
it("upstream Chiang Mai", () => {
	const c = thai(n({ date: "2024-09-15" }));
	expect(c.points.map((x) => x.sign).slice(0, 2)).toEqual([5, 4]);
	expect(c.houses).toHaveLength(12);
	expect(c.points).toHaveLength(11);
});
it("Julian day", () =>
	expect(
		thaiChart(n({ date: "2000-01-01" }).d, 12, 0).calendar.julianDayNumber,
	).toBe(2451545));
it("extra month", () =>
	expect(
		thaiChart(n({ date: "2023-08-01" }).d, 12, 0).calendar.thaiLunarDate
			?.secondEighthMonth,
	).toBe(true));
it.each([
	["2023-08-01", "ขึ้น 15 ค่ำ เดือน 8 ครั้งที่สอง"],
	["2023-08-02", "แรม 1 ค่ำ เดือน 8 ครั้งที่สอง"],
	["2023-07-02", "ขึ้น 15 ค่ำ เดือน 8"],
])(
	"shows the Thai lunar date and distinguishes both eighth months %s",
	(date, label) => {
		const birth = n({ date });
		expect(thai(birth).lunar).toBe(label);
		expect(life(birth).lunar).toBe(label);
	},
);
// TH-MAHA-DAY, documented civil times in the Thai weekday table.
it.each([
	["2024-01-03", "05:59", "อังคาร"],
	["2024-01-03", "06:00", "พุธ"],
	["2024-01-03", "17:59", "พุธ"],
	["2024-01-03", "18:00", "ราหู"],
	["2024-01-03", "23:59", "ราหู"],
	["2024-01-04", "00:00", "ราหู"],
	["2024-01-04", "05:59", "ราหู"],
	["2024-01-04", "06:00", "พฤหัสบดี"],
	["2024-01-05", "05:40", "พฤหัสบดี"],
	["2024-01-07", "05:59", "เสาร์"],
	["2024-01-07", "06:00", "อาทิตย์"],
])("birth ruler %s %s is independent of graph boundary", (date, time, star) => {
	for (const dawn of [false, true]) {
		const chart = life(n({ date, time, dawn }));
		expect(chart.cycle[0].star).toBe(star);
		expect(chart.cycle.filter((x) => x.current)).toHaveLength(1);
	}
});
it.each(["unknown", "approx"] as const)(
	"keeps graph but omits unconfirmed ruler for %s",
	(certainty) => {
		for (const date of ["2024-01-03", "2024-01-04", "2024-01-05"]) {
			const chart = life(n({ date, certainty, dawn: false }));
			expect(chart.values).toHaveLength(12);
			expect(chart.cycle).toEqual([]);
		}
	},
);
it("extra day year", () =>
	expect(thaiChart(n().d, 12, 0).calendar.thaiLunarDate?.yearType).toBe(
		"intercalary-day",
	));
it("zodiac lunar month change", () =>
	expect(life(n({ date: "2024-02-15" })).y).toBe(4));
it("lunar example", () =>
	expect(life(n())).toMatchObject({ w: 3, m: 6, y: 7 }));
it("12 positions", () =>
	expect(graph(3, 6, 7)).toEqual([4, 7, 10, 1, 4, 12, 3, 3, 5, 7, 9, 11]));
it.each([
	[3, "16 12 8 11 14 10 13"],
	[7, "2 7 5 3 1 6 4"],
	[8, "5 7 2 4 6 1 3"],
] as const)("UTD base index %i", (i, x) =>
	expect(bases(3, 6, 7)[i].join(" ")).toBe(x),
);
it.each([
	[4, "4 7 3 6 2 5 1"],
	[5, "1 7 6 5 4 3 2"],
	[6, "2 7 5 3 1 6 4"],
	[7, "4 2 7 5 3 1 6"],
	[8, "2 4 6 1 3 5 7"],
] as const)("GooSiam base index %i", (i, x) =>
	expect(bases(1, 5, 5)[i].join(" ")).toBe(x),
);
it.each([
	["05:59", "1990-05-14"],
	["06:00", "1990-05-15"],
])("dawn %s", (time, date) =>
	expect(n({ time }).localDate.toString()).toBe(date),
);
it("civil", () =>
	expect(n({ time: "05:59", dawn: false }).localDate.day).toBe(15));
it("BE", () =>
	expect(n({ date: "2533-05-15", era: "BE" }).d.equals(n().d)).toBe(true));
it.each([
	"1990-02-29",
	"1900-01-01",
	"2028-01-01",
	"2024-02-31",
	"2024-00-02",
	"2567-10-01",
	"",
])("reject %s", (date) => expect(() => n({ date })).toThrow());
it.each([
	["2024-03-10", "02:30"],
	["2024-11-03", "01:30"],
])("DST %s", (date, time) =>
	expect(() =>
		n({ date, time, province: "", zone: "America/New_York" }),
	).toThrow(),
);
it.each(["unknown", "approx"] as const)("omit uncertain %s", (certainty) => {
	const b = n({ certainty });
	expect(thai(b).houses).toEqual([]);
	expect(western(b).points.some((x) => ["จันทร์", "ลัคนา"].includes(x.name))).toBe(
		false,
	);
	expect(bazi(b, "").rows).toHaveLength(3);
	expect(() => life(b)).toThrow();
});
it("no location", () => expect(thai(n({ province: "" })).houses).toEqual([]));
it("Monday 15", () =>
	expect(periods(1, 15)[1]).toMatchObject({
		star: "อังคาร",
		current: true,
		minor: "อังคาร",
	}));
it("108 years", () => expect(periods(0, 0)[7].to).toBe(108));
it("symbol stable", () =>
	expect(symbol("1990-05-15", "2026-12-31")).toBe(
		symbol("1990-05-15", "2026-12-31"),
	));
