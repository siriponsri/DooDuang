import { fitsVoice } from "../src/thaiVoice";
import { readings } from "../src/editorial";
import { expect, it } from "vitest";
import {
	citation,
	cases,
	entries,
	interpret,
	perspective,
} from "../src/interpretations";
import { situations, type Topic } from "../src/reflections";
import { decks } from "../src/cards";
import { selected } from "../src/DeepReading";
import { rules, contentEdition } from "../src/catalog";
it("indexes 5,700 distinct readings with three pair-specific paragraphs", () => {
	const rows = [...entries()];
	expect(rows).toHaveLength(5700);
	expect(new Set(rows.map((x) => x.advice + x.guidance)).size).toBe(5700);
	for (const [field, n] of Object.entries({
		subject: 95,
		id: 5700,
		insight: 1140,
		check: 60,
		action: 475,
	})) {
		expect(new Set(rows.map((x) => x[field as keyof typeof x])).size).toBe(n);
	}
	for (const pair of [
		["insight", "action"],
		["insight", "check"],
		["check", "action"],
	] as const) {
		expect(new Set(rows.map((x) => x[pair[0]] + x[pair[1]])).size).toBe(5700);
	}
	expect(
		rows.every(
			(x) =>
				x.content_version === contentEdition &&
				x.source_id === "DD-ORIGINAL" &&
				rules.original.some((id) => x.rule_id === id),
		),
	).toBe(true);
	expect(() => interpret("work", 19, 0, 0)).toThrow();
	expect(() => interpret("work", 0, 12, 0)).toThrow();
	expect(() => interpret("work", 0, 0, 5)).toThrow();
});
it("keeps the original 18 choices aligned", () => {
	for (const key of Object.keys(cases) as Topic[]) {
		expect(cases[key]).toHaveLength(19);
		expect(
			cases[key].slice(0, situations[key].length).map((r) => r[0]),
		).toEqual(situations[key].map((r) => r[0].replace("เปลี่ยนงาน", "ย้ายงาน")));
	}
});
it("uses a registered perspective for every bundled card, never for a custom imitation", () => {
	for (const [deck, rows] of Object.entries(decks))
		for (const card of rows) {
			const p = perspective(
				{ deck: deck as Parameters<typeof perspective>[0]["deck"], facts: {} },
				card.id,
			);
			expect(p?.lens).toBeGreaterThanOrEqual(0);
			expect(p?.lens).toBeLessThan(12);
		}
	expect(perspective({ deck: "custom", facts: {} }, "wands-01")).toBeNull();
});
it("keeps a user-selected lens distinct from a chart and changes the advice for a deadline", () => {
	const th = perspective({ facts: { thai: 7, western: 2 }, deck: "" });
	const choice = { topic: "work" as const, subject: 0, stage: 3, lens: -1 };
	expect(selected(choice, th)).toMatchObject({
		id: "deep.work.0.7.3",
		origin: { fact: "thai", value: 7 },
		action: expect.stringContaining("รีบตัดสินใจย้ายงาน"),
	});
	expect(selected({ ...choice, lens: 2 }, th)?.origin).toBe("manual");
	expect(selected({ ...choice, subject: -1 }, th)).toBeNull();
	expect(selected(choice, null)).toBeNull();
	expect(selected({ ...choice, stage: -1 }, th)).toBeNull();
	expect(selected({ ...choice, stage: 0 }, th)?.action).not.toEqual(
		selected(choice, th)?.action,
	);
});

it("exports only the six public source fields for a selected passage", () => {
	expect(citation(interpret("money", 6, 2, 2))).toEqual({
		system_id: "reflection",
		school_id: "creative",
		source_id: "DD-ORIGINAL",
		content_version: contentEdition,
		rule_id: "reflection.situation.v1",
		id: "deep.money.6.2.2",
	});
});

it("checks each rendered passage and the editorial source against the Thai voice rule", () => {
	for (const x of entries())
		if (![x.advice, x.guidance, x.insight, x.check, x.action].every(fitsVoice))
			throw Error(x.id);
	expect(Object.values(readings).flat(2).every(fitsVoice)).toBe(true);
	for (const text of [
		"ตามหลักโหราศาสตร์",
		"ทำการตรวจ",
		"โดยอาศัยสิ่งที่เห็น ซึ่งต้องพิจารณา",
		"คุณกับเรา",
		"ไพ่ใบนี้หมายถึง",
		"คิดก่อน.",
		"สั้นสั้น",
	])
		expect(fitsVoice(text)).toBe(false);
});

it("keeps a shared goal distinct from a joint savings plan for every perspective and circumstance", () => {
	const shared = [...entries()].filter((x) => x.subject === "เป้าหมายร่วมกัน");
	expect(shared).toHaveLength(60);
	for (const x of shared)
		expect(x.advice + x.guidance).not.toMatch(/ออม|เก็บเงิน|เก็บร่วม|ครอบครัว|บัญชี/);
});
