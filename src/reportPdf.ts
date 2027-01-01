import PDFDocument from "pdfkit";
import { sources } from "./catalog";
import type { Reference } from "./savedText";
export type Chapter = {
	scan?: number;
	paragraph?: number;
	heading: string;
	body: string[];
	graph?: number[];
	age?: number;
	newPage?: boolean;
	table?: { headers: string[]; rows: string[][] };
	pageTitle?: string;
};
export function lines(input: string, fits: (line: string) => boolean) {
	const words = new Intl.Segmenter("th", { granularity: "word" });
	const clusters = new Intl.Segmenter("th", { granularity: "grapheme" });
	const result: string[] = [];
	let current = "";
	const add = (piece: string) => {
		if (current && !fits(current + piece)) {
			if (current.trim()) result.push(current.trim());
			current = "";
		}
		current += piece;
	};
	for (const { segment } of words.segment(
		input.normalize("NFC").replace(/\s+/g, " "),
	)) {
		if (fits(segment)) add(segment);
		else for (const piece of clusters.segment(segment)) add(piece.segment);
	}
	if (current.trim()) result.push(current.trim());
	return result;
}
export async function downloadReport(
	day: string,
	date: string,
	chapters: Chapter[],
	subject: string,
	reference?: ReturnType<typeof import("./interpretations").citation>,
	citations: Reference[] = [],
) {
	const face = async (file: string) => {
		const res = await fetch("/fonts/THSarabunNew" + file + ".ttf", {
			redirect: "error",
		});
		if (!res.ok) throw Error("font");
		const data = new Uint8Array(await res.arrayBuffer());
		if (data[0] !== 0 || data[1] !== 1) throw Error("invalid font");
		return data;
	};
	const [regular, bold] = await Promise.all([face(""), face("-Bold")]);
	const doc = new PDFDocument({
		font: "",
		margin: 0,
		autoFirstPage: false,
		bufferPages: true,
		size: "A4",
		pdfVersion: "1.4",
		info: {
			Title: "รายงานภาพรวม",
			Author: "DooDuang",
			...(citations.length
				? { DooDuangEvidence: JSON.stringify(citations) }
				: {}),
			...(reference ? { Keywords: JSON.stringify(reference) } : {}),
		},
	});
	doc.registerFont("body", regular);
	doc.registerFont("head", bold);
	const chunks: Uint8Array<ArrayBuffer>[] = [];
	const result = new Promise<Blob>((resolve, reject) => {
		doc.on("data", (chunk: Uint8Array) => chunks.push(new Uint8Array(chunk)));
		doc.on("error", reject);
		doc.on("end", () => resolve(new Blob(chunks, { type: "application/pdf" })));
	});
	const ink = "#16293a",
		teal = "#196153",
		brass = "#785421",
		muted = "#435564",
		line = "#cbd6dc";
	const left = 48,
		right = 547,
		wide = right - left;
	let y = 0,
		title = "รายงานภาพรวม";
	function font(size: number, heavy = false) {
		return doc.font(heavy ? "head" : "body").fontSize(size);
	}
	function put(
		text: string,
		x: number,
		top: number,
		size = 16,
		heavy = false,
		color = ink,
		align: "left" | "center" | "right" = "left",
	) {
		const f = font(size, heavy);
		const w = f.widthOfString(text);
		f.fillColor(color).text(
			text,
			x - (align === "right" ? w : align === "center" ? w / 2 : 0),
			top,
			{ lineBreak: false },
		);
	}
	function rule(start: number, top: number, end: number, color = line) {
		doc.lineWidth(0.65).moveTo(start, top).lineTo(end, top).stroke(color);
	}
	const mid = (left + right) / 2,
		gold = "#c5a064",
		sage = "#e7efeb";
	function seal(cx: number, cy: number, scale: number) {
		doc.save().translate(cx, cy).scale(scale);
		doc.circle(0, 0, 30).lineWidth(1.4).stroke(brass);
		doc
			.path("M0 -36 Q3 -4 35 0 Q3 4 0 36 Q-3 4 -35 0 Q-3 -4 0 -36 Z")
			.fill(ink);
		doc.circle(0, 0, 5).fill(gold);
		doc.restore();
	}
	function cover() {
		doc.addPage();
		doc.circle(-20, 57, 83).lineWidth(13).stroke(gold);
		doc.circle(40, 163, 14).fill(teal);
		doc.circle(652, 615, 176).lineWidth(28).stroke(teal);
		doc
			.save()
			.fillOpacity(0.76)
			.circle(485, 733, 121)
			.fill("#e2d1b0")
			.restore();
		doc.circle(658, 616, 143).lineWidth(1.4).stroke(gold);
		seal(mid, 164, 1.07);
		put("รายงานภาพรวมดวงชะตา", mid, 240, 44, true, ink, "center");
		put("ฉบับประจำวัน", mid, 311, 21, true, brass, "center");
		put(date, mid, 346, 24, false, ink, "center");
		put("ประเด็นที่เลือก", mid, 456, 17, false, muted, "center");
		put(subject, mid, 485, 28, true, teal, "center");
		put("จัดทำโดย", mid, 641, 16, false, muted, "center");
		put("DooDuang", mid, 664, 26, true, ink, "center");
		put("เพื่อความบันเทิงและการทบทวนตนเอง", mid, 710, 15, false, muted, "center");
	}
	function page() {
		doc.addPage();
		doc.rect(0, 0, 596, 78).fill(sage);
		seal(mid - 54, 38, 0.54);
		put("DooDuang", mid + 12, 17, 22, true, ink, "center");
		put("รายงานประจำวัน", mid + 12, 43, 14, false, muted, "center");
		put(title, mid, 89, 28, true, ink, "center");
		put(date, right, 126, 14, false, muted, "right");
		y = 154;
	}
	function table(columns: string[], entries: string[][]) {
		const multi = columns.length > 3;
		const widths = multi
			? columns.map(() => wide / columns.length)
			: columns.length === 3
				? [102, 125, wide - 227]
				: [133, wide - 133];
		const row = (values: string[], head = false) => {
			const content = values.map((v, i) =>
				lines(
					v,
					(s) => font(15, head || i === 0).widthOfString(s) < widths[i] - 14,
				),
			);
			const height = Math.max(...content.map((c) => c.length), 1) * 19 + 9;
			if (y + height > 760) {
				page();
				if (!head) row(columns, true);
			}
			if (head) doc.rect(left, y, wide, height).fill(sage);
			let x = left;
			content.forEach((cell, i) => {
				const center = multi || head;
				cell.forEach((s, j) => {
					put(
						s,
						x + (center ? widths[i] / 2 : 8),
						y + 4 + j * 19,
						15,
						head || i === 0,
						ink,
						center ? "center" : "left",
					);
				});
				x += widths[i];
			});
			y += height;
			rule(left, y, right, head ? teal : line);
		};
		row(columns, true);
		for (const r of entries) row(r);
		y += 12;
	}
	function graph(points: number[], age: number) {
		const base = age - (age % 12),
			at = age % 12;
		const x = (i: number) => left + 42 + i * 40;
		const top = y + 37;
		const cy = (score: number) => top + 144 - score * 12;
		put("ค่าตามตำรา", left, y - 6, 14, false, muted);
		const center = x(at);
		doc.roundedRect(center - 15, top - 16, 30, 185, 5).fill("#edf4ef");
		for (const value of [0, 3, 6, 9, 12]) {
			rule(left + 22, cy(value), right);
			put(String(value), left + 14, cy(value) - 9, 13, false, muted, "right");
		}
		points.forEach((v, i) => {
			if (i) doc.lineTo(x(i), cy(v));
			else doc.moveTo(x(i), cy(v));
		});
		doc.lineWidth(1.8).lineJoin("round").stroke(teal);
		points.forEach((v, i) => {
			doc
				.circle(x(i), cy(v), i === at ? 4.6 : 3)
				.lineWidth(1.4)
				.fillAndStroke(i === at ? brass : "#ffffff", i === at ? brass : teal);
			put(
				String(v),
				x(i),
				cy(v) - 22,
				14,
				true,
				i === at ? brass : ink,
				"center",
			);
			put(
				String(base + i + 1),
				x(i),
				cy(0) + 5,
				14,
				i === at,
				i === at ? brass : muted,
				"center",
			);
		});
		put("อายุย่าง (ปี)", right, cy(0) + 26, 14, false, muted, "right");
		y = cy(0) + 56;
	}
	cover();
	page();
	for (const [index, chapter] of chapters.entries()) {
		if (chapter.pageTitle) title = chapter.pageTitle;
		const required = chapter.scan
			? 67 +
				chapter.body.reduce(
					(height, p) =>
						height +
						7 +
						22 * lines(p, (s) => font(16).widthOfString(s) <= wide - 2).length,
					0,
				)
			: chapter.graph
				? 335
				: 85;
		if (chapter.newPage || y + required > 757) page();
		const ref = chapter.heading === "ตรวจสอบที่มา";
		put(String(index + 1) + ". " + chapter.heading, left, y, 20, true, teal);
		y += 33;
		if (chapter.table) table(chapter.table.headers, chapter.table.rows);
		if (chapter.graph) graph(chapter.graph, chapter.age ?? 0);
		const size = ref ? 14 : 16,
			leading = ref ? 18 : 22;
		for (const para of chapter.body) {
			const rows = lines(para, (s) => font(size).widthOfString(s) <= wide - 2);
			if (y + rows.length * leading > 761 && rows.length < 20) page();
			for (const row of rows) {
				if (y + leading > 761) page();
				put(row, left, y, size);
				y += leading;
			}
			y += ref ? 4 : 7;
		}
		if (chapter.scan && chapter.paragraph) {
			const label =
				"เปิดต้นฉบับหน้า " +
				(chapter.scan - 8) +
				" ย่อหน้าที่ " +
				chapter.paragraph +
				" ของราศีนี้ในหน้านี้";
			put(label, left, y, 15, true, teal);
			const w = font(15, true).widthOfString(label);
			doc.link(left, y, w, 22, sources.book[4] + "#page=" + chapter.scan);
			rule(left, y + 20, left + w, teal);
			y += 26;
		}
		y += 14;
	}
	const count = doc.bufferedPageRange().count;
	for (let i = 1; i < count; i++) {
		doc.switchToPage(i);
		rule(left, 778, right);
		put("เพื่อความบันเทิงและการทบทวนตนเอง", left, 788, 14, false, muted);
		put(
			"หน้า " + i + " จาก " + (count - 1),
			right,
			788,
			14,
			true,
			muted,
			"right",
		);
	}
	doc.end();
	const url = URL.createObjectURL(await result);
	const a = document.createElement("a");
	a.href = url;
	a.download = "DooDuang-" + day + ".pdf";
	a.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
