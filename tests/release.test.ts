import { expect, it } from "vitest";
import { defaults } from "../src/config";
import {
	candidate,
	checkLocalPaths,
	testedScope,
	testPrefix,
	workflows,
} from "../src/release";
import type { Env } from "../src/pipeline";

const late = Date.parse("2027-01-01T16:59:59Z");
const next = late + 1000;

it.each(workflows)(
	"builds a %s candidate from the saved lane and live siblings",
	(scope) => {
		const draft = structuredClone(defaults);
		for (const lane of workflows) draft[lane][0].variant = 2;
		const merged = candidate(defaults, draft, scope, false)!;
		for (const lane of workflows)
			expect(merged[lane][0].variant).toBe(lane === scope ? 2 : 0);
		expect(defaults[scope][0].variant).toBe(0);
		expect(candidate(defaults, draft, "all", false)).toEqual(draft);
		draft.limits.general = 9;
		expect(candidate(defaults, draft, scope, false)).toEqual(merged);
		draft.notice = "ฉบับแก้ไข";
		expect(candidate(defaults, draft, scope, false)).toBeNull();
		expect(candidate(defaults, draft, scope, true)).toEqual(merged);
	},
);
it("rejects prior stamps, a new release, and crossings of midnight Bangkok", () => {
	const digest = "b".repeat(64);
	const stamp = testPrefix("single", "rc", late) + digest;
	expect(testedScope(stamp, "rc", late)).toBe("single");
	expect(testedScope(stamp, "rc2", late)).toBeNull();
	expect(testedScope(stamp, "rc", next)).toBeNull();
	expect(testedScope(digest, "rc", late)).toBeNull();
	expect(testedScope(null, "rc", late)).toBeNull();
});
it("checks each local path for each topic with no permission to contact a provider", async () => {
	const cfg = structuredClone(defaults);
	cfg.single[0].variant = 1;
	cfg.general[0].variant = 2;
	cfg.overview[0].provider = "workers_ai";
	const checks = await checkLocalPaths({} as Env, cfg);
	expect(checks).toHaveLength(15);
	expect(new Set(checks.map((x) => x.topic + "." + x.mode)).size).toBe(15);
	for (const c of checks) {
		expect(c.passed).toBe(true);
		expect(c.choice).toBe({ single: 1, general: 2, overview: 0 }[c.mode]);
	}
});
