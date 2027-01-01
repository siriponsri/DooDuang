import { it, expect } from "vitest";
import { retrieve, angles } from "../src/reflections";
import { pairs, synthesize } from "../src/synthesis";
import { compute } from "../src/reading";

it("ties every comparison to two available notes from different systems", () => {
	expect(new Set(pairs.map((x) => x[0])).size).toBe(pairs.length);
	expect(new Set(pairs.map((x) => x.slice(2, 4).sort().join("/"))).size).toBe(
		pairs.length,
	);
	for (const [key, kind, left, right, text] of pairs) {
		const facts = Object.fromEntries(
			[left, right].map((id) => [id.split(".")[0], Number(id.split(".")[1])]),
		);
		const { notes } = retrieve("today", -1, facts);
		expect(synthesize(notes, true)).toMatchObject([
			{ id: "pair." + key, kind, text },
		]);
		expect(synthesize(notes, false)).toEqual([]);
		expect(synthesize(notes.slice(1), true)).toEqual([]);
		expect(
			synthesize([{ ...notes[0], text: "other" }, notes[1]], true),
		).toEqual([]);
	}
});
it("prioritizes tradeoffs, uses no vote count and keeps unsupported combinations apart", () => {
	const matched = synthesize(
		retrieve("today", -1, { thai: 1, western: 0, life: 1, bazi: 9 }).notes,
		true,
	);
	expect(matched.map((x) => x.id)).toEqual(["pair.trial-rest"]);
	expect(
		synthesize(retrieve("today", -1, { thai: 0, western: 6 }).notes, true),
	).toEqual([]);
	expect(
		synthesize([{ id: "life.0", system: "life", text: angles.life[0] }], true),
	).toEqual([]);
});
it("exercises actual exact-time and unknown-time charts", () => {
	const p = {
		date: "2024-09-15",
		time: "08:30",
		certainty: "exact",
		zone: "Asia/Bangkok",
		province: "TH-50",
		dawn: false,
		era: "CE",
		yun: "",
	} as const;
	const c = compute(p, "2027-01-01", "thai", true);
	expect(
		c.folios.every((f) =>
			c.th?.points.some((x) => x.name === f.name && x.sign === f.sign),
		),
	).toBe(true);
	expect(
		compute(
			{ ...p, time: "", certainty: "unknown" },
			"2027-01-01",
			"thai",
			true,
		).folios,
	).toEqual([]);
	const known = compute(
		{ ...p, date: "1990-04-16" },
		"2027-01-01",
		"thai",
		true,
	);
	expect(known.folios.find((x) => x.name === "อาทิตย์")?.page).toBe(18);
	expect(
		compute({ ...p, date: "1990-08-20" }, "2027-01-01", "thai", true).folios,
	).toEqual([]);
	expect(
		compute(
			{ ...p, date: "1991-08-20" },
			"2027-01-01",
			"thai",
			true,
		).folios.map((x) => x.id),
	).toEqual(["chak.20.leo.3", "chak.22.sagittarius.2"]);
});

it("compares both observed Sun combinations for each sign without counting a second vote", () => {
	for (let thai = 0; thai < 12; thai++)
		for (const western of [thai, (thai + 1) % 12]) {
			const { notes } = retrieve("today", -1, { thai, western });
			const read = synthesize(notes, true);
			expect(read).toHaveLength(1);
			expect(read[0].notes.map((n) => n.id).sort()).toEqual([
				"thai." + thai,
				"western." + western,
			]);
			expect(synthesize(notes, false)).toEqual([]);
		}
});

it("keeps the comparison tied to the two selected prompts", () => {
	for (const [thai, western, required, excluded] of [
		[3, 3, /เวลา.*พูด.*ต้องการ/, /รับปาก|คำมั่น|ช่วย/],
		[10, 11, /เป้าหมาย.*คิดก่อนตอบ/, /ส่วนใหญ่|ลงคะแนน/],
		[5, 5, /จำเป็น.*ทีละขั้น/, /เรียบร้อย|ความสวย/],
	] as const) {
		const [pair] = synthesize(
			retrieve("today", -1, { thai, western }).notes,
			true,
		);
		expect(pair.text).toMatch(required);
		expect(pair.text).not.toMatch(excluded);
	}
});
