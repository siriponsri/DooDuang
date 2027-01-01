import { it, expect } from "vitest";
import { ruleFile, previewRules, reviewRules } from "../src/ruleBook";
import { defaults, type Config } from "../src/config";
const rule: Config["rules"][number] = {
	id: "test",
	system: "thai",
	topic: "work",
	title: "เรื่องงาน",
	text: "ควรตรวจขอบเขตก่อนรับงาน",
	source: "DD-ORIGINAL",
	section: "บททดลองเรื่องงาน",
	verified: true,
	rights: "original",
};
it("exports only editorial data, clears approvals on import and never overwrites", () => {
	const exported = ruleFile([rule], 12);
	expect(Object.keys(JSON.parse(exported)).sort()).toEqual([
		"base",
		"edition",
		"format",
		"rules",
	]);
	const added = previewRules(exported, []).added;
	expect(added).toEqual([{ ...rule, verified: false }]);
	expect(previewRules(exported, added)).toMatchObject({
		skipped: 1,
		added: [],
		merged: added,
	});
	expect(previewRules(exported, [rule]).merged[0].verified).toBe(true);
	expect(() => previewRules(exported, [{ ...rule, text: "อีกข้อความ" }])).toThrow(
		/ไม่เขียนทับ/,
	);
});
it("rejects unknown versions, invalid dependencies, foreign keys and oversized batches", () => {
	const valid = JSON.parse(ruleFile([rule], 12));
	for (const patch of [
		{ format: "other" },
		{ edition: "old" },
		{ base: -2 },
		{ general: defaults.general },
		{ rules: [rule, rule] },
		{ rules: [{ ...rule, value: 12 }] },
		{ rules: [{ ...rule, source: "unknown" }] },
		{ rules: [{ ...rule, text: "<html>" }] },
	]) {
		expect(() =>
			previewRules(JSON.stringify({ ...valid, ...patch }), []),
		).toThrow();
	}
	expect(() => previewRules("ก".repeat(44000), [])).toThrow();
	expect(() =>
		previewRules(
			JSON.stringify(valid),
			Array.from({ length: 60 }, (_, i) => ({ ...rule, id: "r" + i })),
		),
	).toThrow();
});
it("distinguishes same output, overlapping rules, disjoint values and topic filters", () => {
	const x = { ...rule, value: 1 },
		y = { ...x, id: "second", value: 2 };
	expect(reviewRules([x, y], []).overlaps).toHaveLength(0);
	expect(
		reviewRules([x, { ...y, value: 1, topic: "today" }], []).overlaps,
	).toHaveLength(0);
	const r = reviewRules(
		[x, { ...y, topic: "all", value: undefined }],
		[x, { ...rule, id: "third" }],
	);
	expect(r.removed.map((n) => n.id)).toEqual(["third"]);
	expect(r.updates.map((n) => n.id)).toEqual(["second"]);
	expect(r.overlaps).toMatchObject([{ duplicate: true }]);
	expect(
		reviewRules([x, { ...y, topic: "all", value: 1, text: "ทบทวนข้อตกลง" }], [])
			.overlaps[0].duplicate,
	).toBe(false);
});

it.each(["K5.3", "K5.4", "K5.5", "K5.6", "K5.7"])(
	"imports %s editorial files as unverified drafts under the current schema",
	(edition) => {
		const old = { ...JSON.parse(ruleFile([rule], 9)), edition };
		const read = previewRules(JSON.stringify(old), []);
		expect(read.edition).toBe(edition);
		expect(read.merged).toEqual([{ ...rule, verified: false }]);
		expect(() =>
			previewRules(
				JSON.stringify({ ...old, rules: [{ ...rule, rights: "foreign" }] }),
				[],
			),
		).toThrow();
		expect(() =>
			previewRules(JSON.stringify(old), [{ ...rule, text: "ข้อความอื่น" }]),
		).toThrow();
	},
);
