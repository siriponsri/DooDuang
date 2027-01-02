import { expect, it } from "vitest";
import { bazi, normalize, type Profile } from "../src/engines";
import { branches, elements, stems, tenGods } from "../src/BaziChart";

const p: Profile = {
	date: "1990-05-15",
	era: "CE",
	time: "09:30",
	certainty: "exact",
	zone: "Asia/Bangkok",
	province: "",
	dawn: false,
	yun: "1",
};
const n = (q: Partial<Profile> = {}) => normalize({ ...p, ...q }, "2027-01-02");
const times = [
	"00:30",
	"02:30",
	"04:30",
	"06:30",
	"08:30",
	"10:30",
	"12:30",
	"14:30",
	"16:30",
	"18:30",
	"20:30",
	"22:30",
];

const zh = (thaiEl: string) =>
	Object.keys(elements).find((z) => thaiEl.startsWith(elements[z])) ?? "";
const stemThaiEl = (s: string) => (stems[s] ?? "").split(" ")[1] ?? "";
const branchThaiEl = (b: string) => (branches[b] ?? "").split(" ")[2] ?? "";
const yang = (s: string) => stemThaiEl(s).endsWith("หยาง");
const seq = ["木", "火", "土", "金", "水"];
const gap = (a: string, b: string) => (seq.indexOf(b) - seq.indexOf(a) + 5) % 5;
const part: Record<number, string> = {
	0: "ธาตุเดียวกัน",
	1: "ธาตุที่ธาตุวันเกิดก่อให้เกิด",
	2: "ธาตุที่ธาตุวันเกิดควบคุม",
	3: "ธาตุที่ควบคุมธาตุวันเกิด",
	4: "ธาตุที่ก่อให้เกิดธาตุวันเกิด",
};
// Each ten god is a gap plus polarity against the day stem.
const gods: Record<number, [string, string]> = {
	0: ["比肩", "劫财"],
	1: ["食神", "伤官"],
	2: ["偏财", "正财"],
	3: ["七杀", "正官"],
	4: ["偏印", "正印"],
};
const godOf = (day: string, other: string) =>
	gods[gap(zh(stemThaiEl(day)), zh(stemThaiEl(other)))][yang(day) === yang(other) ? 0 : 1];

it("maps every ten god text to its element and polarity relation", () => {
	for (const [key, [g]] of Object.entries(gods)) {
		for (const [i, k] of [g, gods[+key][1]].entries()) {
			expect(tenGods[k]).toBe(part[+key] + (i === 0 ? " ขั้วเดียวกัน" : " ต่างขั้ว"));
		}
	}
	expect(tenGods.日主).toBe("ธาตุวันเกิด");
});

it("sample chart matches the known ground truth", () => {
	const c = bazi(n(), "1");
	expect(c.master).toBe("庚");
	expect(c.rows).toEqual([
		["庚午", "金火", "丁 己", "比肩", "正官 正印"],
		["辛巳", "金火", "丙 庚 戊", "劫财", "七杀 比肩 偏印"],
		["庚辰", "金土", "戊 乙 癸", "日主", "偏印 正财 伤官"],
		["辛巳", "金火", "丙 庚 戊", "劫财", "七杀 比肩 偏印"],
	]);
	expect(c.luck[0]).toBe("1997 壬午");
});

it("covers 60 days and 12 periods with consistent Thai mappings", () => {
	const seenStems = new Set<string>();
	const seenBranches = new Set<string>();
	const seenGods = new Set<string>();
	for (let i = 0; i < 62; i++) {
		const date = new Date(Date.UTC(1990, 4, 15 + i)).toISOString().slice(0, 10);
		const c = bazi(n({ date, time: times[i % 12] }), "");
		const day = c.master;
		expect(stems[day]).toBeTruthy();
		for (const row of c.rows) {
			if (row.length === 0) continue;
			const stem = row[0][0];
			const branch = row[0][1];
			seenStems.add(stem);
			seenBranches.add(branch);
			expect(stems[stem]).toBeTruthy();
			expect(branches[branch]).toBeTruthy();
			// Field 2 must be the mapped elements of stem and branch.
			expect(row[1]).toBe(zh(stemThaiEl(stem)) + zh(branchThaiEl(branch)));
			const hidden = row[2] ? row[2].split(" ") : [];
			const hd = row[4] ? row[4].split(" ") : [];
			expect(hd).toHaveLength(hidden.length);
			hidden.forEach((h, j) => {
				seenStems.add(h);
				expect(stems[h]).toBeTruthy();
				if (hd[j] === "日主") expect(h).toBe(day);
				else expect(hd[j]).toBe(godOf(day, h));
				seenGods.add(hd[j]);
			});
			if (row[3] === "日主") expect(stem).toBe(day);
			else expect(row[3]).toBe(godOf(day, stem));
			seenGods.add(row[3]);
		}
		for (const entry of c.luck) {
			const gz = entry.split(" ")[1];
			seenStems.add(gz[0]);
			seenBranches.add(gz[1]);
			expect(stems[gz[0]]).toBeTruthy();
			expect(branches[gz[1]]).toBeTruthy();
		}
	}
	expect([...seenStems].sort()).toEqual(Object.keys(stems).sort());
	expect([...seenBranches].sort()).toEqual(Object.keys(branches).sort());
	expect([...seenGods].sort()).toEqual(Object.keys(tenGods).sort());
});

it("keeps the 3-row shape without a birth time and empty rows whole", () => {
	expect(bazi(n({ certainty: "unknown", time: "" }), "").rows).toHaveLength(3);
	for (const time of ["00:00", "12:00", "23:59"]) {
		for (const row of bazi(n({ date: "2024-02-04", time }), "").rows)
			expect(row.length === 0 || row.length === 5).toBe(true);
	}
});
