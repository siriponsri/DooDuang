import { beforeEach, expect, it, vi } from "vitest";
import { readSession, writeSession } from "../src/session";
import { compute, resultEnvelope } from "../src/reading";

const values = new Map<string, string>();
beforeEach(() => {
	values.clear();
	vi.stubGlobal("sessionStorage", { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) });
});
it("discards another day and corrupt data", () => {
	writeSession({ day: "2027-01-01", reports: [] });
	expect(readSession("2027-01-02")).toBeUndefined();
	expect(values.size).toBe(0);
	values.set("dooduang.readings", "{");
	expect(readSession("2027-01-01")).toBeUndefined();
	expect(values.size).toBe(0);
});
it("preserves the chart envelope through JSON", () => {
	const chart = compute({ date: "2024-01-04", time: "05:59", certainty: "exact", era: "CE", zone: "Asia/Bangkok", province: "", dawn: false, yun: "" }, "2027-01-01", "life", false);
	type Args = Parameters<typeof resultEnvelope>;
	const receipt = { version: 1, offset: 0, swatches: [] } as unknown as Args[1];
	const q = { day: "2027-01-01", deck: "" } as Args[2];
	expect(resultEnvelope(JSON.parse(JSON.stringify(chart)), receipt, q)).toBe(resultEnvelope(chart, receipt, q));
});
