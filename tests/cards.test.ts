import { afterEach, describe, expect, it, vi } from "vitest";
import { decks, draw, type Card } from "../src/cards";
import { fitsVoice } from "../src/thaiVoice";

afterEach(() => vi.unstubAllGlobals());

function stubRandom(words: number[]) {
	let cursor = 0;
	vi.stubGlobal("crypto", {
		getRandomValues<T extends ArrayBufferView>(array: T): T {
			const values = array as unknown as Uint32Array;
			for (let i = 0; i < values.length; i += 1)
				values[i] = words[cursor++] ?? 0;
			return array;
		},
	});
}

describe("card catalogs", () => {
	it("keeps 216 distinct plain-language readings without the known invented scenes", () => {
		const texts = Object.values(decks)
			.flat()
			.flatMap((x) => (x.reverse ? [x.meaning, x.reverse] : [x.meaning]));
		expect(texts.length).toBe(216);
		expect(new Set(texts).size).toBe(216);
		for (const t of texts) {
			expect(fitsVoice(t), t).toBe(true);
			expect(t).not.toMatch(
				/ไฟเริ่มติดแล้ว|งานส่วนแรกส่งออกไปแล้ว|งานถึงจุดที่ควรฉลอง|คนในทีมต้องการ|ได้สิ่งที่ขอแล้ว|ผลงานเริ่มเป็นที่เห็น|ภาพครอบครัวที่อยากเห็น|[a-zA-Z0-9]/u,
			);
		}
		expect(decks.tarot.find((x) => x.id === "wands-03")?.meaning).toMatch(
			/^เริ่มแล้วควรติดตามผลให้ถึงปลายทาง ถ้าส่งงานต่อ/,
		);
		for (const text of texts) {
			expect(text).not.toMatch(
				/สื่อถึง|^ไพ่|^ภาพนี้|เมื่อสิ่งเดิมกำลังจบ|เรื่องที่ทำให้ไม่สบายใจ/,
			);
			expect(text.trim()).toMatch(/^.{8,} .{12,}$/u);
		}
		expect(decks.tarot[0].meaning).toMatch(/^เริ่มได้ถ้ายังถอยกลับได้ /);
		expect(decks.tarot[0].reverse).toMatch(/^เริ่มโดยไม่เตรียมตัวเสี่ยงเกินไป /);
		expect(decks.oracle[5].meaning).toContain("ถ้าไม่แน่ใจ");
		expect(decks.oracle[6].meaning).toContain("ถ้าจะจบ");
		expect(decks.lenormand[2].meaning).not.toContain("เวลาเดินทาง");
		expect(decks.lenormand[34].meaning).toContain("ถ้าต้องปรับตัว");
	});
	it("contains 78 uniquely named RWS cards with upright and reversed Thai meanings", () => {
		expect(decks.tarot).toHaveLength(78);
		expect(new Set(decks.tarot.map((card) => card.name)).size).toBe(78);
		expect(new Set(decks.tarot.map((card) => card.id)).size).toBe(78);
		expect(
			new Set(decks.tarot.flatMap((card) => [card.meaning, card.reverse])).size,
		).toBe(156);
		expect(
			decks.tarot.every((card) => card.meaning.trim() && card.reverse?.trim()),
		).toBe(true);
	});

	it("keeps the conventional Petit Lenormand order and original symbolic sets", () => {
		expect(decks.lenormand).toHaveLength(36);
		expect(decks.lenormand.map((card) => card.name)).toEqual([
			"Rider",
			"Clover",
			"Ship",
			"House",
			"Tree",
			"Clouds",
			"Snake",
			"Coffin",
			"Bouquet",
			"Scythe",
			"Whip",
			"Birds",
			"Child",
			"Fox",
			"Bear",
			"Stars",
			"Stork",
			"Dog",
			"Tower",
			"Garden",
			"Mountain",
			"Crossroads",
			"Mice",
			"Heart",
			"Ring",
			"Book",
			"Letter",
			"Man",
			"Woman",
			"Lily",
			"Sun",
			"Moon",
			"Key",
			"Fish",
			"Anchor",
			"Cross",
		]);
		expect(decks.oracle.length).toBeGreaterThanOrEqual(12);
		expect(decks.chinese_cards.length).toBeGreaterThanOrEqual(12);
		for (const deck of [decks.lenormand, decks.oracle, decks.chinese_cards]) {
			expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length);
			expect(deck.every((card) => card.meaning.length > 0)).toBe(true);
		}
	});
});

describe("draw", () => {
	const cards: Card[] = [
		{ id: "a", name: "A", meaning: "หนึ่ง" },
		{ id: "b", name: "B", meaning: "สอง" },
		{ id: "c", name: "C", meaning: "สาม" },
		{ id: "d", name: "D", meaning: "สี่" },
		{ id: "e", name: "E", meaning: "ห้า" },
	];

	it.each([1, 3, 5])("draws exactly %i distinct cards", (count) => {
		stubRandom(Array(20).fill(0));
		const result = draw(cards, count, false);
		expect(result).toHaveLength(count);
		expect(new Set(result.map((card) => card.id)).size).toBe(count);
		expect(result.every((card) => card.reversed === false)).toBe(true);
	});

	it("uses secure random indices and marks reversed cards only when enabled", () => {
		stubRandom([1, 1, 0, 0, 0, 1]);
		expect(
			draw(cards, 3, true).map(({ id, reversed }) => [id, reversed]),
		).toEqual([
			["b", true],
			["a", false],
			["c", true],
		]);
		stubRandom([0, 1]);
		expect(draw(cards, 1, false)[0]?.reversed).toBe(false);
	});

	it("rejects unsupported counts, malformed decks and non-boolean reversal settings", () => {
		expect(() => draw(cards, 2, false)).toThrow(RangeError);
		expect(() => draw([], 1, false)).toThrow(TypeError);
		expect(() => draw([{ ...cards[0]! }, { ...cards[0]! }], 1, false)).toThrow(
			/unique/,
		);
		expect(() => draw(cards, 1, "yes" as unknown as boolean)).toThrow(
			/boolean/,
		);
	});

	it("rejects sampling when secure randomness is unavailable", () => {
		vi.stubGlobal("crypto", undefined);
		expect(() => draw(cards, 1, false)).toThrow(/Secure randomness/);
	});
});
