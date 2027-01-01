import { expect, test } from "vitest";
import { lines } from "../src/reportPdf";
test("Thai wrapping never detaches marks or loses a cluster", () => {
	const text = "การงาน  ความสัมพันธ์ ช่วงนี้ตั้งเป้าหมายให้ชัดเจน e\u0301 1234567890";
	const norm = text.normalize("NFC").replace(/\s+/g, "");
	const clusters = (s: string) =>
		Array.from(
			new Intl.Segmenter("th", { granularity: "grapheme" }).segment(s),
			(v) => v.segment,
		);
	for (const width of [3, 7, 22]) {
		const out = lines(text, (s) => s.length <= width);
		expect(out.every((s) => s.length && s.length <= width)).toBe(true);
		expect(out.flatMap((s) => clusters(s.replace(/\s/g, "")))).toEqual(
			clusters(norm),
		);
	}
});
