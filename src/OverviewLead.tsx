import type { Chart } from "./reading";
import type { RequestData } from "./config";
import type { selected } from "./DeepReading";
import type { retrieve } from "./reflections";

type Note = ReturnType<typeof retrieve>["notes"][number];
export type OverviewProps = {
	q: RequestData; c: Chart; focus: ReturnType<typeof selected> | null;
	subject: string | undefined; lead: string; summary: string; concern: number;
	combined: { title: string; body: string; sharedSun: string; notes: Note[]; references: { id: string }[] }[];
	caption: Record<string, string>; reading: ReturnType<typeof retrieve>;
	compare: string; limits: string; exportPdf: () => void; saving: boolean; pdfError: string;
};
export function OverviewLead({ q, c, focus, subject, lead, summary, concern, combined, caption, reading, compare, limits, exportPdf, saving, pdfError }: OverviewProps) {
	return (
		<>
			{q.mode === "overview" && (
				<>
					<div className="overview-lead">
						<h2>{focus?.subject ?? subject ?? lead}</h2>
						<p>{focus?.advice ?? summary}</p>
						{combined.map((x, i) => (
							<details key={x.references[0].id} className="pair-reading">
								<summary>{x.title}</summary>
								{(i > 0 || focus || concern >= 0) && <p>{x.body}</p>}
								{x.notes.map((n) => (
									<p key={n.id}>
										<b>{caption[n.system]}</b> {n.text}
									</p>
								))}
								<p>
									{x.sharedSun ||
										"ข้อสรุปนี้มาจากการเทียบคำแนะนำของ DooDuang ทั้งสองข้อ"}
								</p>
								<details>
									<summary>ที่มาของข้อสรุป</summary>
									{x.references.map((r) => (
										<p key={r.id}>
											<small>{Object.values(r).join(" / ")}</small>
										</p>
									))}
								</details>
							</details>
						))}
						{!combined.length && reading.notes.length > 1 && (
							<small>
								{c.exact
									? "ยังไม่มีบทที่เทียบผลคู่นี้ จึงแยกคำแนะนำไว้ตามวิธีอ่าน"
									: "เมื่อเวลาเกิดไม่แน่ชัด จะแยกอ่านแต่ละวิธี"}
							</small>
						)}
						<p>{compare}</p>
						<small>{limits}</small>
						<div className="actions">
							<button
								className="primary"
								type="button"
								onClick={exportPdf}
								disabled={saving}
							>
								{saving ? "กำลังจัดหน้า" : "ดาวน์โหลด PDF"}
							</button>
							<small>สร้างในเครื่อง ไม่ใช้สิทธิ์เพิ่ม</small>
						</div>
						{pdfError && <p role="alert">{pdfError}</p>}
					</div>
					<nav className="jump" aria-label="สารบัญรายงาน">
						{c.th && <a href="#thai">ผังไทย</a>}
						{c.gr && <a href="#life">กราฟชีวิต</a>}
						{c.cn && <a href="#china">ปาจื้อ</a>}
						{c.we && <a href="#west">ตะวันตก</a>}
						{q.deck && <a href="#deck">ไพ่</a>}
						<a href="#explore">เรื่องใกล้ตัว</a>
					</nav>
				</>
			)}
		</>
	);
}
