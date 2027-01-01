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

it("keeps tradeoffs first and avoids using the same Sun as two distinct inputs on a tie", () => {
	for (const [facts, key] of [
		[{ thai: 2, western: 2, life: 5 }, "compare-sources"],
		[{ thai: 10, western: 10, life: 9 }, "invite-new"],
		[{ thai: 11, western: 11, life: 1 }, "rest"],
		[{ thai: 5, western: 6, bazi: 6 }, "fix-limits"],
	] as const) {
		const { notes } = retrieve("today", -1, facts);
		const match = synthesize(notes, true);
		expect(match.map((x) => x.id)).toEqual(["pair." + key]);
		expect(synthesize([...notes].reverse(), true)).toEqual(match);
		expect(synthesize(notes, false)).toEqual([]);
	}
});

it("selects disjoint comparisons with the most tradeoffs, then the most pairs, then distinct inputs", () => {
	let count = 0;
	for (let thai = 0; thai < 12; thai++)
		for (const western of [thai, (thai + 1) % 12])
			for (let life = 1; life <= 12; life++)
				for (let bazi = 0; bazi < 10; bazi++) {
					const { notes } = retrieve("today", -1, {
						thai,
						western,
						life,
						bazi,
					});
					const matches = synthesize(notes, true);
					const ids = new Set(notes.map((n) => n.id));
					const options = pairs.filter((p) => ids.has(p[2]) && ids.has(p[3]));
					const systems = matches.flatMap((m) => m.notes.map((n) => n.system));
					if (new Set(systems).size !== systems.length)
						throw Error("system reused");
					const rank = (group: typeof options) =>
						[
							group.filter((p) => p[1] === "balance").length,
							group.length,
							Number(
								!group.some((p) =>
									[p[2], p[3]].every((id) => /^(thai|western)\./.test(id)),
								),
							),
						].join("");
					const chosen = options.filter((p) =>
						matches.some((m) => m.id === "pair." + p[0]),
					);
					const alternatives = options.flatMap((p, i) => [
						[p],
						...options
							.slice(i + 1)
							.filter((q) => new Set([p[2], p[3], q[2], q[3]]).size === 4)
							.map((q) => [p, q]),
					]);
					expect(rank(chosen)).toBe(alternatives.map(rank).sort().at(-1));
					count++;
				}
	expect(count).toBe(2880);
});
