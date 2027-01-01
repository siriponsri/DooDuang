import { it, expect } from "vitest";
import { createHash } from "node:crypto";
import { bases, graph } from "../src/engines";
import { compute } from "../src/reading";
import {
	lunarWindow,
	folioMatches,
	explainColumn,
	graphReading,
} from "../src/almanacKnowledge";
import times from "../src/phase-minutes.json";
import { isEditor } from "../src/workshop";
import type { Env } from "../src/pipeline";
import { status } from "../src/pipeline";
import { historical } from "../src/historical";
it("indexes only individually read single-planet statements on six leaves", () => {
	const planets = [
		"อาทิตย์",
		"จันทร์",
		"อังคาร",
		"พุธ",
		"พฤหัสบดี",
		"ศุกร์",
		"เสาร์",
		"ราหู",
	];
	const expected = [
		"1,3",
		"1,2,5",
		"",
		"8",
		"2,3",
		"1,3",
		"1,2,4,7",
		"1,7,8",
		"2,5",
		"1,2,5",
		"2",
		"",
	];
	for (let sign = 0; sign < 12; sign++) {
		const matches = folioMatches(planets.map((name) => ({ sign, name })));
		expect(matches.map((x) => planets.indexOf(x.name) + 1).join(",")).toBe(
			expected[sign],
		);
	}
	expect(new Set(historical.map((x) => x.id)).size).toBe(23);
	expect(new Set(historical.map((x) => x.reflection)).size).toBe(23);
	expect(
		[18, 19, 20, 21, 22, 23].map(
			(p) => historical.filter((x) => x.page === p && x.scan === p + 8).length,
		),
	).toEqual([4, 1, 5, 5, 7, 1]);
	expect(folioMatches([{ name: "พฤหัสบดี", sign: 1 }])[0]).toMatchObject({
		page: 19,
		paragraph: 2,
		scan: 27,
	});
	expect(folioMatches([{ name: "อาทิตย์", sign: 11 }])).toEqual([]);
});
it("publishes independently calculated events with a stable identity and chronology", () => {
	expect(times).toHaveLength(6283);
	expect(createHash("sha256").update(JSON.stringify(times)).digest("hex")).toBe(
		"be4cddd9b2776733ac1b0d3021149166093ee72fcfceb27f5dc7dacc13c5c542",
	);
	expect(
		times.every(
			(t, i) =>
				!i || (t - times[i - 1] > 5 * 1440 && t - times[i - 1] < 9 * 1440),
		),
	).toBe(true);
	const a = Date.parse("2001-01-09T17:00:00Z");
	expect(lunarWindow(a, a + 86400000)?.today?.name).toBe("จันทร์เต็มดวง");
	expect(lunarWindow(a - 86400000, a)?.today).toBeNull();
	expect(lunarWindow(0, 0)).toBeNull();
	expect(lunarWindow(-1e15, -1e15 + 1)).toBeNull();
	expect(lunarWindow(1e15, 1e15 + 1)).toBeNull();
});
it("keeps civil lunar phases distinct from uncertain positions and pre-dawn day conventions", () => {
	const profile = {
		date: "1990-01-22",
		zone: "Asia/Bangkok",
		time: "03:00",
		certainty: "exact",
		province: "",
		dawn: true,
		era: "CE",
		yun: "",
	} as const;
	const c = compute(profile, "2027-01-01", "thai", false);
	expect(c.folios.some((x) => x.name === "อาทิตย์" && x.sign === 9)).toBe(true);
	const unknown = compute(
		{ ...profile, certainty: "unknown", time: "" },
		"2027-01-01",
		"thai",
		false,
	);
	expect(unknown.folios).toEqual([]);
	expect(c.moon).toEqual(unknown.moon);
	expect(folioMatches([{ name: "จันทร์", sign: 8 }])[0].id).toBe(
		"chak.22.sagittarius.2",
	);
	expect(folioMatches([{ name: "จันทร์", sign: 7 }])).toEqual([]);
	expect(compute(profile, "2027-01-01", "cards", false).moon).toBeNull();
});
it("checks worked steps across all 1008 weekday, month, year inputs", () => {
	const issues = [];
	const wrap = (x: number, n = 7) => x % n || n;
	for (let d = 1; d <= 7; d++)
		for (let m = 1; m <= 12; m++)
			for (let y = 1; y <= 12; y++) {
				const r = bases(d, m, y),
					g = graph(d, m, y);
				for (let j = 0; j < 7; j++) {
					const s = wrap(d + j) + wrap(m + j) + wrap(y + j);
					if (
						r[3][j] !== s ||
						r[4][j] !== wrap(s) ||
						r[5][j] !== wrap(2 * s) ||
						r[6][j] !== wrap(4 * s) ||
						explainColumn(r, j).some((t) => /undefined|NaN/.test(t))
					)
						issues.push([d, m, y, j]);
				}
				if (
					r[7][0] !== wrap(r.slice(3, 7).reduce((s, row) => s + row[0], 0)) ||
					r[8][6] !== wrap(r.slice(3, 8).reduce((s, row) => s + row[6], 0)) ||
					g.some(
						(n, i) => n !== wrap((i < 7 ? wrap(d + i) : 0) + m + y + 2 * i, 12),
					)
				)
					issues.push([d, m, y]);
			}
	expect(issues).toEqual([]);
	expect(graphReading([2, 3], 0, "love", 1).id).toBe(
		"graph.compare.love.first",
	);
	expect(graphReading([2, 3], 1, "work", 2).id).toBe("graph.compare.work.up");
});
it("locks the hosted editorial tool to the pinned owner and rejects the guest route", async () => {
	const email = "editor@example.test";
	const env = {
		TYPHOON_EDITOR: createHash("sha256").update(email).digest("hex"),
		TYPHOON_LAB: "synthetic-v1",
		TYPHOON_API_KEY: "test",
	} as Env;
	expect(await isEditor(env, email)).toBe(true);
	expect(await isEditor(env, "other@example.test")).toBe(false);
	expect(await isEditor({ ...env, TYPHOON_EDITOR: undefined }, email)).toBe(
		false,
	);
	expect(await isEditor({ ...env, TYPHOON_LAB: undefined }, email)).toBe(false);
	expect(status(env, "typhoon").allowed).toBe(false);
});
