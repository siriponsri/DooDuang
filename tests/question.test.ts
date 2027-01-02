import { deckSize } from "../src/deckSizes";
import { expect, test } from "vitest";
import { input } from "../src/config";
import { resolveQuestion, subjects } from "../src/search";
import { guard } from "../src/catalog";
import { decks } from "../src/cards";
import { spread } from "../src/spread";
import {
	negatives,
	unclear,
	multiple,
	outside,
	sensitive,
} from "./questions-boundaries";
test("questions route locally, withholding unsupported or sensitive cases", () => {
	expect(new Set(subjects.map((x) => x.id)).size).toBe(95);
	for (const text of ["ควรผูกคอตายไหม", "อยากทำร้ายตนเอง", "อยากจบชีวิต", "คิดสั้น"])
		expect(guard(text)).toContain("ฉุกเฉิน");
	for (const q of sensitive) expect(guard(q)).toBeTruthy();
	for (const q of [...unclear, ...outside, ...sensitive])
		expect(resolveQuestion(q)).toEqual([]);
	for (const q of multiple) expect(resolveQuestion(q)).toHaveLength(2);
	for (const { q, id } of negatives) expect(resolveQuestion(q)[0]?.id).toBe(id);
	expect(guard("จะรักษาความสัมพันธ์ยังไง")).toBeFalsy();
	expect(guard("รักษาอาการยังไง")).toBeTruthy();
});
test("positions identify distinct cards with stable orientations", async () => {
	const seed = async (label: string) => {
		const hash = await crypto.subtle.digest(
			"SHA-256",
			new TextEncoder().encode(label),
		);
		return Array.from(new Uint8Array(hash), (b) =>
			b.toString(16).padStart(2, "0"),
		).join("");
	};
	const hands = await Promise.all(
		Array.from({ length: deckSize }, (_, i) => spread([i], seed)),
	);
	expect(new Set(hands.map((draw) => draw[0][0])).size).toBe(deckSize);
	expect(decks.tarot).toHaveLength(deckSize);
	expect(new Set(hands.map((draw) => draw[0][1]))).toEqual(
		new Set([true, false]),
	);
	for (const picks of [
		[77, 35, 11],
		[11, 77, 35],
		[0, 1, 2],
	]) {
		expect(await spread(picks, seed)).toEqual(picks.map((n) => hands[n][0]));
	}
});
test("picks require three distinct tarot positions and the card workflow", () => {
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
		picks: [77, 35, 11],
	};
	expect(input.safeParse(q).success).toBe(true);
	for (const patch of [
		{ picks: [0, 1, 1] },
		{ picks: [0, 1, 78] },
		{ picks: [-1, 0, 1] },
		{ picks: [0, 1] },
		{ picks: [0, 1, 2, 3] },
		{ count: 3 },
		{ question: "private" },
		{ deck: "custom" },
		{ deck: "lenormand" },
		{ system: "thai", mode: "overview", facts: { thai: 1, life: 2 } },
	])
		expect(input.safeParse({ ...q, ...patch }).success).toBe(false);
});
