import { expect, test } from "vitest";
import { input } from "../src/config";
import { resolveQuestion, subjects } from "../src/search";
import { guard } from "../src/catalog";
import { decks } from "../src/cards";
import { spread, spreadDecks } from "../src/spread";
import {
	negatives,
	unclear,
	multiple,
	outside,
	sensitive,
} from "./questions-boundaries";
test("questions route locally, withholding unsupported or sensitive cases", () => {
	expect(new Set(subjects.map((x) => x.id)).size).toBe(95);
	for (const q of sensitive) expect(guard(q)).toBeTruthy();
	for (const q of [...unclear, ...outside, ...sensitive])
		expect(resolveQuestion(q)).toEqual([]);
	for (const q of multiple) expect(resolveQuestion(q)).toHaveLength(2);
	for (const { q, id } of negatives) expect(resolveQuestion(q)[0]?.id).toBe(id);
	expect(guard("จะรักษาความสัมพันธ์ยังไง")).toBeFalsy();
	expect(guard("รักษาอาการยังไง")).toBeTruthy();
});
test("each pick chooses from a stable hand, with different positions and independent decks", async () => {
	const seed = async () => "000100020003000400050001";
	const hands = await Promise.all(
		[0, 1, 2, 3, 4].map((i) => spread([i, i, i, i], seed)),
	);
	for (const [i, name] of spreadDecks.entries()) {
		const ids = hands.map((draw) => draw[i][0]);
		expect(new Set(ids).size).toBe(5);
		for (const id of ids)
			expect(decks[name].some((c) => c.id === id)).toBe(true);
	}
	const picks = [2, 0, 4, 1];
	expect(await spread(picks, seed)).toEqual(picks.map((n, i) => hands[n][i]));
});
test("mixed picks cannot be attached to a different workflow or carry the question", () => {
	const q = {
		id: crypto.randomUUID(),
		day: "2027-01-01",
		system: "cards",
		mode: "general",
		deck: "tarot",
		count: 1,
		topic: "work",
		facts: {},
		consent: false,
		binding: "a".repeat(64),
		picks: [0, 4, 2, 1],
	};
	expect(input.safeParse(q).success).toBe(true);
	for (const patch of [
		{ picks: [0, 1, 2] },
		{ picks: [0, 1, 2, 5] },
		{ picks: [-1, 0, 0, 0] },
		{ count: 3 },
		{ question: "private" },
		{ deck: "custom" },
		{ system: "thai", mode: "overview", facts: { thai: 1, life: 2 } },
	])
		expect(input.safeParse({ ...q, ...patch }).success).toBe(false);
});
