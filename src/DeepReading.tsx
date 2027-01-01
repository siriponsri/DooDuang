import { useState } from "react";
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
	return s.subject < 0 || lens === undefined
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
					<h2>อ่านให้ตรงกับเรื่องที่เจอ</h2>
					<p>เลือกเรื่องใกล้ตัวเพื่อดูตัวอย่างและวิธีรับมือ เปลี่ยนได้โดยไม่ใช้สิทธิ์เพิ่ม</p>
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
						<h3>
							{entry.subject} ในมุม{entry.lens}
						</h3>
						<p>{entry.insight}</p>
						<p>
							<strong>ถามตัวเอง</strong> {entry.check}
						</p>
						<p>
							<strong>เริ่มตรงนี้</strong> {entry.action}
						</p>
					</>
				)}
			</div>
			{entry && (
				<>
					<small>
						{s.lens < 0
							? "ใช้" + theme?.via + " เลือกประเด็นชวนคิด"
							: "อ่านตามมุมที่เลือกเอง"}{" "}
						เป็นตัวอย่างจากชีวิตประจำวัน{overview ? " บทนี้จะอยู่ในไฟล์ PDF ด้วย" : ""}
					</small>
					{admin ? (
						<p>
							{entry.source_id} / {entry.content_version} / {entry.id}
						</p>
					) : (
						<details>
							<summary>ที่มาของบทนี้</summary>
							<p>
								ดูดวงเขียนตัวอย่างและคำถามสำหรับสถานการณ์นี้โดยเฉพาะ
								ใช้ทบทวนทางเลือกของตัวเอง เหตุการณ์ในตัวอย่างอาจต่างจากชีวิตจริง
							</p>
							<small>
								{entry.source_id} / {entry.content_version} / {entry.id}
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
