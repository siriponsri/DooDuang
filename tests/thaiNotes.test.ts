import { describe, expect, it } from "vitest";
import { normalize, thai, life, type Profile } from "../src/engines";
import { rules, sources } from "../src/catalog";
import { thaiNotes } from "../src/thaiNotes";

const profile: Profile = {
	date: "1990-05-15",
	era: "CE",
	time: "10:30",
	certainty: "exact",
	zone: "Asia/Bangkok",
	province: "",
	dawn: false,
	yun: "",
};
describe("thaiNotes", () => {
	it("returns distinct traceable reflections tied to actual chart facts", () => {
		const birth = normalize(profile, "2026-12-31");
		const result = thaiNotes(thai(birth), life(birth), "work");
		expect(result.length).toBeGreaterThan(3);
		expect(result.length).toBeLessThanOrEqual(8);
		expect(new Set(result.map((x) => x.id)).size).toBe(result.length);
		for (const note of result) {
			const source = Object.keys(sources).find(
				(k) => sources[k as keyof typeof sources][0] === note.source,
			) as keyof typeof sources;
			expect(source).toBeTruthy();
			expect(rules[source]).toContain(note.rule);
			expect(note.fact).toBeTruthy();
			expect(note.text).toContain("เรื่องงาน");
		}
	});
	it("does not invent timed features for unknown time or missing inputs", () => {
		const birth = normalize(
			{ ...profile, certainty: "unknown", time: "" },
			"2026-12-31",
		);
		const notes = thaiNotes(thai(birth), life(birth), "work");
		expect(notes.map((x) => x.id)).not.toContain("asc-sign-v1");
		expect(notes.map((x) => x.id)).not.toContain("planet-house-v1");
		expect(notes.map((x) => x.id)).not.toContain("planet-quality-v1");
		expect(thaiNotes(undefined, undefined, "work")).toEqual([]);
	});
});
