import { describe, expect, it } from "vitest";
import { dateInfo, parsePaste } from "../src/birthDate";

describe("birth date entry", () => {
	it("understands both eras and leap days", () => {
		expect(dateInfo("15", "05", "2533", "BE").message).toContain("อังคาร");
		expect(dateInfo("15", "05", "1990", "CE").message).toContain("2533");
		expect(dateInfo("29", "02", "2543", "BE").message).toContain("กุมภาพันธ์");
		expect(dateInfo("31", "02", "2533", "BE").message).toContain("ไม่มี");
		expect(dateInfo("15", "05", "1990", "BE").suggestCE).toBe(true);
	});
	it("parses pasted dates", () => {
		expect(parsePaste("15/05/2533")).toBe("2533-05-15");
		expect(parsePaste("15-5-2533")).toBe("2533-05-15");
	});
});
