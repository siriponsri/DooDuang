import { useState } from "react";
import { citation } from "./interpretations";
import { topics } from "./catalog";
import {
	cases,
	domains,
	lenses,
	stages,
	interpret,
	type perspective,
} from "./interpretations";
import type { Topic } from "./reflections";
type Theme = ReturnType<typeof perspective>;
export type Choice = {
	topic: Topic;
	subject: number;
	stage: number;
	lens: number;
};
export function selected(s: Choice, theme: Theme) {
	const lens = s.lens < 0 ? theme?.lens : s.lens;
	return s.subject < 0 || s.stage < 0 || lens === undefined
		? null
		: {
				...interpret(s.topic, s.subject, lens, s.stage),
				origin: s.lens < 0 ? theme : "manual",
			};
}
export function DeepReading({
	selection: s,
	change,
	theme,
	domain,
	overview = false,
	admin = false,
}: {
	selection: Choice;
	change: (x: Choice) => void;
	theme: Theme;
	domain: Topic;
	overview?: boolean;
	admin?: boolean;
}) {
	const entry = selected(s, theme);
	const list = overview || admin ? domains : [domain];
	return (
		<section className="deep" id="situations">
			{!admin && (
				<>
					<h2>คำแนะนำตามเรื่องที่เลือก</h2>
					<p>เลือกเรื่องและสถานการณ์ได้ถ้าต้องการคำแนะนำเพิ่ม ไม่ใช้สิทธิ์เพิ่ม</p>
				</>
			)}
			<div className="deep-options">
				<label>
					เรื่องที่สนใจ
					<select
						value={s.subject < 0 ? "" : s.topic + "." + s.subject}
						onChange={(e) => {
							const [key, index] = e.target.value.split(".");
							change({
								...s,
								topic: (key || domain) as Topic,
								subject: key ? Number(index) : -1,
								stage: admin ? s.stage : -1,
							});
						}}
					>
						<option value="">เลือกสถานการณ์</option>
						{list.map((t) => (
							<optgroup key={t} label={topics[t]}>
								{cases[t].map(([name], i) => (
									<option key={name} value={t + "." + i}>
										{name}
									</option>
								))}
							</optgroup>
						))}
					</select>
				</label>
				{s.subject >= 0 && (
					<>
						<label>
							ตอนนี้เป็นอย่างไร
							<select
								value={s.stage}
								onChange={(e) =>
									change({ ...s, stage: Number(e.target.value) })
								}
							>
								{!admin && <option value={-1}>เลือกเฉพาะข้อที่ตรง</option>}
								{stages.map((x, i) => (
									<option key={x} value={i}>
										{x}
									</option>
								))}
							</select>
						</label>
						<label>
							มุมที่อยากอ่าน
							<select
								value={s.lens}
								onChange={(e) => change({ ...s, lens: Number(e.target.value) })}
							>
								{!admin && (
									<option value={-1}>
										{theme
											? lenses[theme.lens] + " จาก" + theme.via
											: "เลือกมุมอ่าน"}
									</option>
								)}
								{lenses.map((x, i) => (
									<option key={x} value={i}>
										{x}
									</option>
								))}
							</select>
						</label>
					</>
				)}
			</div>
			<div aria-live="polite" aria-atomic="true">
				{entry && (
					<>
						<h3>{entry.subject}</h3>
						<p>
							<strong>{entry.advice}</strong>
						</p>
						<p>{entry.guidance}</p>
						<details open={admin || undefined}>
							<summary>ดูตัวอย่างและคำถามประกอบ</summary>
							<p>ตัวอย่างนี้ใช้ประกอบการอ่านเท่านั้น</p>
							<p>{entry.insight}</p>
							<p>{entry.action}</p>
							<p>{entry.check}</p>
						</details>
					</>
				)}
			</div>
			{entry && (
				<>
					<small>
						{s.lens < 0
							? "เลือกตัวอย่างเรื่อง" + entry.lens + "จาก" + theme?.via
							: "มุมที่เลือกเอง"}{" "}
						{overview ? " บทนี้จะอยู่ในไฟล์ PDF ด้วย" : ""}
					</small>
					{admin ? (
						<p>
							{Object.entries(citation(entry)).map(([key, value]) => (
								<span key={key} style={{ display: "block" }}>
									{
										{
											source_id: "ที่มา",
											content_version: "ฉบับ",
											system_id: "ระบบ",
											school_id: "แนวทาง",
											rule_id: "กฎ",
											id: "บทอ่าน",
										}[key]
									}{" "}
									{value}
								</span>
							))}
						</p>
					) : (
						<details>
							<summary>ที่มาของบทนี้</summary>
							<p>
								ดูดวงเขียนตัวอย่างและคำถามสำหรับสถานการณ์นี้โดยเฉพาะ
								ใช้ทบทวนทางเลือกของตัวเอง เหตุการณ์ในตัวอย่างอาจต่างจากชีวิตจริง
							</p>
							<small>
								{Object.entries(citation(entry)).map(([key, value]) => (
									<span key={key} style={{ display: "block" }}>
										{
											{
												source_id: "ที่มา",
												content_version: "ฉบับ",
												system_id: "ระบบ",
												school_id: "แนวทาง",
												rule_id: "กฎ",
												id: "บทอ่าน",
											}[key]
										}{" "}
										{value}
									</span>
								))}
							</small>
						</details>
					)}
				</>
			)}
		</section>
	);
}
export function LibraryPreview() {
	const [choice, set] = useState<Choice>({
		topic: "work",
		subject: 0,
		stage: 0,
		lens: 0,
	});
	return (
		<details>
			<summary>เปิดดูบทอ่านตามสถานการณ์ 5,700 แบบ</summary>
			<p>
				เลือกจาก 95 เรื่อง แต่ละเรื่องมี 12 มุมอ่านและ 5 สถานการณ์ย่อย เนื้อหาชุดนี้มากับเว็บไซต์
				การทดลองที่นี่ไม่มีผลกับผู้ใช้
			</p>
			<DeepReading
				admin
				domain="work"
				selection={choice}
				change={set}
				theme={null}
			/>
		</details>
	);
}
