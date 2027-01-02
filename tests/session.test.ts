import { beforeEach, expect, it, vi } from "vitest";
import { readSession, writeSession } from "../src/session";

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
