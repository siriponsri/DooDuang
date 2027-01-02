import { graphReading } from "./almanacKnowledge";
import { signs } from "./engines";
import { colors, evidence, contentEdition, type Source } from "./catalog";
import { citation } from "./interpretations";
import type { OverviewProps } from "./OverviewLead";
import type { Receipt } from "./client";
import type { Page, Reference, Passage } from "./savedText";
import type { thaiFocus } from "./thaiFocus";
import type { thaiNotes } from "./thaiNotes";

type ExportReportProps = Pick<OverviewProps, "saving" | "c" | "q" | "reading" | "caption" | "focus" | "subject" | "lead" | "summary" | "compare" | "limits" | "combined"> & {
	save: (value: boolean) => void; failPdf: (value: string) => void;
	r: Receipt; book: Passage[]; entry: OverviewProps["focus"];
	a: number | undefined; b: number | undefined; dated: string; zoneName: string; wd: number;
	anchors: ReturnType<typeof thaiFocus>; extra: ReturnType<typeof thaiNotes>; page: Page;
	ref: (system_id: string, rule_id: string, id: string, source_id?: string, school_id?: string, content_version?: string) => Reference;
	v: number;
};
export async function exportReport({ saving, save, failPdf, c, q, r, book, entry, reading, caption, a, b, dated, focus, subject, lead, summary, compare, limits, zoneName, wd, anchors, extra, combined, page, ref, v }: ExportReportProps) {
		if (saving) return;
		save(true);
		failPdf("");
		try {
			const { downloadReport } = await import("./reportPdf");
			const sourceKeys: Source[] = ["original", "weekday"];
			if (book.length) sourceKeys.push("book");
			if (c.th) sourceKeys.push("thai");
			if (c.gr) sourceKeys.push("life", "graph");
			if (c.cn) sourceKeys.push("bazi");
			if (c.we) sourceKeys.push("western");
			if (q.deck === "tarot" || q.deck === "lenormand") sourceKeys.push(q.deck);
			const personal = entry
				? [
						{
							heading: entry.subject,
							newPage: true,
							pageTitle: "เรื่องใกล้ตัว",
							body: [
								entry.advice,
								entry.guidance,
								"เรื่องที่เลือก   " + entry.stage,
								"มุมอ่าน   " + entry.lens,
							],
						},
						{ heading: "ตัวอย่างประกอบ", body: [entry.insight, entry.action] },
						{ heading: "คำถามสำหรับตัวอย่างนี้", body: [entry.check] },
					]
				: [];
			const chartNotes = reading.notes.map((n) => [
				caption[n.system],
				n.system === "thai" && a !== undefined
					? "อาทิตย์ราศี" + signs[a]
					: n.system === "western" && b !== undefined
						? "อาทิตย์ราศี" + signs[b]
						: n.system === "life"
							? "ค่ากราฟ " + q.facts.life
							: n.system === "bazi" && q.facts.bazi !== undefined
								? "ธาตุ" +
									["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"][Math.floor(q.facts.bazi / 2)]
								: "ข้อมูลไม่พอ",
				n.text.replace(/^ลอง/, ""),
			]);
			await downloadReport(
				q.day,
				dated,
				[
					{
						heading: focus?.subject ?? subject ?? lead,
						body: [focus?.advice ?? summary, compare, limits],
					},
					{
						heading: "แต่ละวิธีชวนให้มองเรื่องใด",
						body: [],
						table: {
							headers: ["ศาสตร์", "ผลคำนวณ", "ประเด็นที่อ่านได้"],
							rows: chartNotes,
						},
					},
					{
						heading: "ข้อมูลที่ใช้คำนวณ",
						body: [
							"ใช้เวลาของ" +
								zoneName +
								"   " +
								(c.exact ? "ระบุเวลาเกิด" : "เวลาเกิดไม่แน่ชัด") +
								"   " +
								(c.place ? "อ้างอิงพื้นที่ " + c.place : "ไม่ได้ระบุพื้นที่"),
							...(c.gr ? ["วันเกิดตามปฏิทินไทย " + c.gr.lunar] : []),
						],
					},
					{
						heading: "สีและเลขประจำวัน",
						body: [
							"สี" +
								colors[wd][0] +
								"   เลข " +
								((c.digit + r.offset) % 10) +
								"   ใช้เป็นสัญลักษณ์เพื่อความบันเทิง",
						],
					},
					{
						heading: c.gr ? "กราฟชีวิตรอบสิบสองปี" : "ขอบเขตของผัง",
						pageTitle: "กราฟชีวิตและจังหวะรายปี",
						graph: c.gr?.values,
						age: c.gr?.age,
						newPage: true,
						body: [
							c.gr
								? "อายุย่าง " +
									(c.gr.age + 1) +
									" ปี ค่าในตำรา " +
									c.gr.values[c.gr.age % 12] +
									" จาก 12 ตัวเลขแสดงลำดับในรอบปี ไม่ใช่คะแนนความสำเร็จ"
								: "ข้อมูลวันหรือเขตเวลาไม่พอสำหรับกราฟชีวิต",
							...(c.gr
								? [
										graphReading(
											c.gr.values,
											c.gr.age % 12,
											q.topic,
											c.gr.age + 1,
										).fact,
										"ตัวอย่างชวนคิด   " +
											graphReading(
												c.gr.values,
												c.gr.age % 12,
												q.topic,
												c.gr.age + 1,
											).text,
									]
								: []),
							...anchors
								.slice(0, 1)
								.map((n) => "ตัวอย่างจากตำแหน่งในผัง   " + n.text),
						],
					},

					...(c.gr
						? [
								{
									heading: "เลข 7 ตัว 9 ฐาน",
									newPage: true,
									pageTitle: "รายละเอียดผังไทย",
									body: [
										"อ่านตารางจากบนลงล่าง สามแถวแรกมาจากวัน เดือน และปีเกิด แถวที่สี่รวมตัวเลขในช่องเดียวกัน อีกห้าแถวใช้ผลรวมมาคิดต่อ",
									],
									table: {
										headers: ["ฐาน", "1", "2", "3", "4", "5", "6", "7"],
										rows: c.gr.rows.map((row, i) => [
											String(i + 1),
											...row.map(String),
										]),
									},
								},
								{
									heading: "จุดที่ใช้ประกอบการอ่าน",
									body: extra.slice(0, 3).map((n) => "ตัวอย่าง   " + n.text),
								},
							]
						: []),
					...personal,
					...r.rules.map((rule, i) => ({
						heading: "คำอ่านเสริม " + (i + 1),
						pageTitle: "บทอ่านจากผู้ดูแล",
						newPage: i === 0,
						body: [rule.title, rule.text],
					})),
					...(combined.length || book.length
						? [
								...combined.map((x, i) => ({
									newPage: i === 0,
									pageTitle: "เทียบข้อคิดจากแต่ละวิธี",
									heading: x.title,
									body: [
										x.body,
										...x.notes.map((n) => caption[n.system] + "   " + n.text),
										...(x.sharedSun ? [x.sharedSun] : []),
									],
								})),
								...(book.length
									? [
											{
												heading: "วิธีอ่านตำรา",
												pageTitle: "คำอ่านจากจักรทีปนี",
												newPage: true,
												body: [
													"ข้อความจากฉบับ พ.ศ. 2469 สรุปความเชื่อในยุคนั้น เราใช้ผังปัจจุบันค้นตำแหน่งที่ตรงกัน ยังยืนยันไม่ได้ว่าผู้แต่งใช้วิธีคำนวณเดียวกัน คำแนะนำเป็นงานเขียนของ DooDuang",
												],
											},
										]
									: []),
								...c.folios.map((x, i) => ({
									heading: book[i].title,
									body: [x.gloss, "คำแนะนำจาก DooDuang   " + x.reflection],
									scan: x.scan,
									paragraph: x.paragraph,
								})),
							]
						: []),
					{
						heading: "คำอ่านนี้มาจากไหน",
						pageTitle: "ที่มาและวิธีอ่าน",
						newPage: true,
						body: [
							"วันเกิดใช้คำนวณตำแหน่งดาวและตัวเลข ส่วนคำชวนคิดเป็นงานเขียนของดูดวง ใช้ประกอบการทบทวนเรื่องที่กำลังสนใจ",
							"ราศีในแต่ละตำราอาจต่างกัน เพราะแต่ละวิธีกำหนดจุดเริ่มนับราศีต่างกัน",
							...sourceKeys.map((s) => {
								const e = evidence(s, v);
								return e.title + " โดย " + e.creator;
							}),
							...(c.moon
								? ["ปฏิทินดวงจันทร์ตามเวลาประเทศไทย ตรวจเทียบกับตารางของนาซา"]
								: []),
							...(entry
								? ["ดูรหัสอ้างอิงของบทตามสถานการณ์ได้ในช่องคำสำคัญของคุณสมบัติไฟล์ PDF"]
								: []),
							"หากต้องการตรวจวิธีคำนวณ ให้เปิดรายงานในเว็บแล้วเลือกที่มาและวิธีอ่านใต้หัวข้อที่สนใจ",
							"ฉบับเนื้อหา " +
								contentEdition.slice(1) +
								"   ฉบับการตั้งค่า " +
								r.version,
						],
					},
				],
				focus?.subject ?? "ภาพรวม",
				entry ? citation(entry) : undefined,
				[
					...page.passages.flatMap((p) => p.references),
					...(c.gr
						? [
								ref(
									"life",
									"graph.compare",
									graphReading(
										c.gr.values,
										c.gr.age % 12,
										q.topic,
										c.gr.age + 1,
									).id,
								),
							]
						: []),
				],
			);
		} catch {
			failPdf("สร้างไฟล์ไม่สำเร็จ ลองเปิดผ่านเบราว์เซอร์รุ่นล่าสุดแล้วกดอีกครั้ง");
		} finally {
			save(false);
		}
	}
