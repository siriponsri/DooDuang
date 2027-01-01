import { LibraryPreview } from "./DeepReading";
import { useState } from "react";
import { editorial, editorialNotes } from "./editorial";
import { retrieve, angles, situations, type Topic } from "./reflections";
import { systems, topics } from "./catalog";
import { signs } from "./engines";
import { api } from "./client";
import type { Config } from "./config";
type Rule = Config["rules"][number];
function label(key: string, i: number) {
	return key === "life"
		? "ระดับ " + (i + 1)
		: key === "bazi"
			? "ดิถี " + Array.from("甲乙丙丁戊己庚辛壬癸")[i]
			: "อาทิตย์อยู่ราศี" + signs[i];
}
export function RuleCondition({
	rule,
	set,
}: {
	rule: Rule;
	set: (i?: number) => void;
}) {
	const list = angles[rule.system];
	if (!list) return null;
	return (
		<label>
			แสดงคำอ่านนี้เมื่อผังเป็น
			<select
				value={rule.value ?? ""}
				onChange={(e) =>
					set(e.target.value === "" ? undefined : Number(e.target.value))
				}
			>
				<option value="">ทุกค่า</option>
				{list.map((_, i) => (
					<option
						key={label(rule.system, i)}
						value={i + Number(rule.system === "life")}
					>
						{label(rule.system, i)}
					</option>
				))}
			</select>
		</label>
	);
}
export function Library() {
	const [filter, search] = useState("");
	const rows = [
		...Object.entries(angles).flatMap(([system, list]) =>
			list.map((text, i) => ({
				id: system + "." + (i + Number(system === "life")),
				label: systems[system as keyof typeof systems] + " " + label(system, i),
				text,
			})),
		),
		...Object.entries(situations).flatMap(([topic, list]) =>
			list.map(([name, , action, question], i) => ({
				id: topic + "." + i,
				label: topics[topic as Topic] + " " + name,
				text: action + " " + question,
			})),
		),
	];
	const found = rows.filter((x) =>
		(x.id + " " + x.label + " " + x.text).includes(filter),
	);
	return (
		<>
			<LibraryPreview />
			<details>
				<summary>ค้นบทอ่านประจำระบบ ({rows.length})</summary>
				<p>
					บทชวนคิดที่เขียนสำหรับเว็บ ใช้ประกอบผังโดยแยกจากคำอธิบายตามตำรา
					เพิ่มกฎของคุณต่อท้ายได้ในแบบฟอร์มด้านล่าง
				</p>
				<label>
					ค้นตามราศี ประเด็น หรือรหัส
					<input value={filter} onChange={(e) => search(e.target.value)} />
				</label>
				<p>พบ {found.length} รายการ</p>
				{found.map((x) => (
					<p key={x.id}>
						<b>{x.label}</b>
						<br />
						{x.text}
						<br />
						<small>DD-ORIGINAL / {x.id}</small>
					</p>
				))}
			</details>
		</>
	);
}
type Result = {
	status: string;
	ms?: number;
	tokens?: number;
	draft?: { text: string; ids: string[] };
};
export function Workshop({
	enabled,
	csrf,
	rules,
}: {
	enabled: boolean;
	csrf: string;
	rules: Rule[];
}) {
	const [topic, ask] = useState<Topic>("work"),
		[index, choose] = useState(0),
		[variant, select] = useState(0),
		[tone, style] = useState("warm"),
		[busy, wait] = useState(false),
		[result, show] = useState<Result>();
	const facts = { thai: variant, life: ((variant + 3) % 12) + 1 };
	const summary = retrieve(topic, index, facts);
	const selected = rules.filter(
		(r) =>
			(r.topic === "all" || r.topic === topic) &&
			(r.system === "thai" || r.system === "life") &&
			(r.value === undefined || facts[r.system] === r.value),
	);
	async function send() {
		wait(true);
		show(undefined);
		try {
			show(
				await api<Result>(
					"admin/typhoon",
					{ topic, index, variant, tone },
					csrf,
				),
			);
		} catch {
			show({ status: "error" });
		} finally {
			wait(false);
		}
	}
	return (
		<section>
			<h2>จำลองคำอ่าน</h2>
			<p>ลองเปลี่ยนโจทย์และผังสมมติ ดูว่าร่างกฎไหนทำงานก่อนเผยแพร่</p>
			<fieldset disabled={busy} onChange={() => show(undefined)}>
				<div className="fields">
					<label>
						หัวข้อทดลอง
						<select
							value={topic}
							onChange={(e) => {
								ask(e.target.value as Topic);
								choose(0);
							}}
						>
							{Object.entries(topics).map(([k, v]) => (
								<option key={k} value={k}>
									{v}
								</option>
							))}
						</select>
					</label>
					<label>
						บริบท
						<select value={index} onChange={(e) => choose(+e.target.value)}>
							{situations[topic].map(([s], i) => (
								<option key={s} value={i}>
									{s}
								</option>
							))}
						</select>
					</label>
					<label>
						ผังสมมติ
						<select value={variant} onChange={(e) => select(+e.target.value)}>
							{signs.map((s, i) => (
								<option key={s} value={i}>
									{s} กราฟ {((i + 3) % 12) + 1}
								</option>
							))}
						</select>
					</label>
					<label>
						น้ำเสียง
						<select value={tone} onChange={(e) => style(e.target.value)}>
							<option value="warm">ตรงประเด็น</option>
							<option value="short">กระชับ</option>
							<option value="question">ระบุสิ่งที่ต้องตรวจเพิ่ม</option>
						</select>
					</label>
				</div>
				<h3>จากคลังความรู้</h3>
				<p>คำถามสมมติ เรื่อง{summary.label} ควรพิจารณาอะไรก่อนตัดสินใจ</p>
				{summary.notes.map((n) => (
					<p key={n.id}>
						{n.text} <small>{n.id}</small>
					</p>
				))}
				<p>
					{editorial(topic, index).text} <small>{summary.id}</small>
				</p>
				<p>กฎของคุณที่ตรงเงื่อนไข {selected.length} รายการ</p>
				{selected.map((r) => (
					<p key={r.id}>
						{r.title} {r.text}
					</p>
				))}
				{rules
					.filter((r) => !selected.includes(r))
					.map((r) => (
						<p key={r.id}>
							{r.title} ยังไม่แสดง เพราะ
							{r.topic !== "all" && r.topic !== topic
								? "เลือกหัวข้อคนละเรื่อง"
								: r.system !== "thai" && r.system !== "life"
									? "ผังทดลองนี้มีเฉพาะผังไทยและกราฟชีวิต"
									: "ผลคำนวณไม่ตรงเงื่อนไข"}
						</p>
					))}
				<h3>เรียบเรียงด้วย Typhoon 2.5</h3>
				<details>
					<summary>ดูคำถามและข้อมูลที่จะส่งให้โมเดล</summary>
					<p>เรื่อง{summary.label} ควรพิจารณาอะไรก่อนตัดสินใจ</p>
					{editorialNotes(topic, index).map((n) => (
						<p key={n.id}>
							{n.text} <small>{n.id}</small>
						</p>
					))}
				</details>
				<p>
					โมเดลร่างจากประเด็นและวิธีตรวจสอบที่เลือกเท่านั้น ผังสมมติมีไว้ตรวจเงื่อนไขกฎ
					หากต้องการตรวจร่างของคุณ ให้บันทึกและกดทดสอบร่างที่ท้ายหน้า
				</p>
				<p>
					{enabled
						? "เฉพาะเจ้าของบัญชี วันละ 6 ครั้งตามเวลา UTC ส่งเฉพาะโจทย์สมมติและข้อความประจำระบบให้ Typhoon ซึ่งเก็บข้อมูลการใช้งาน ไม่ส่งข้อมูลผู้ใช้หรือร่างที่คุณเขียน"
						: "ยังไม่เปิด API ทดสอบในสภาพแวดล้อมนี้ ใช้ตัวอย่างจากคลังด้านบนได้"}
				</p>
				<button type="button" disabled={!enabled || busy} onClick={send}>
					{busy ? "กำลังร่าง…" : "ทดลองเขียนจากโจทย์สมมติ"}
				</button>
			</fieldset>
			<div role="status">
				{result &&
					(result.draft ? (
						<>
							<h3>
								{result.draft.text === editorial(topic, index).text
									? "ข้อความตรงกับต้นฉบับทุกคำ"
									: "ร่างที่ต้องตรวจเทียบกับต้นฉบับ"}
							</h3>
							<p>{result.draft.text}</p>
							<small>
								{result.draft.ids.join(" / ")} {result.ms} ms{" "}
								{result.tokens ?? "ไม่ทราบจำนวน"} tokens
							</small>
							<h4>ตรวจร่างก่อนใช้</h4>
							<p>
								ระบบตรวจคำสำคัญได้บางส่วน เจ้าของต้องเทียบผู้กระทำ เวลา
								และเงื่อนไขกับข้อเสนอเดิมทีละข้อ
							</p>
							{editorialNotes(topic, index).map((item, i) => (
								<p key={item.id}>
									<b>{i === 0 ? "ประเด็นเดิม" : "ข้อเสนอเดิม"}</b> {item.text}
								</p>
							))}
							<p>
								ตรวจว่าร่างเก็บเงื่อนไขครบ ไม่เติมเหตุการณ์ และไม่เขียนเหมือนสิ่งที่เสนอเกิดขึ้นแล้ว
								ต้องให้คนตรวจทุกครั้งก่อนใช้ ไม่มีการเผยแพร่อัตโนมัติ
							</p>
						</>
					) : (
						<p>
							{result.status === "budget"
								? "ครบโควตาทดลองแล้ว"
								: result.status === "rejected"
									? "ร่างไม่ผ่านการตรวจรูปแบบ ภาษา หรือคำสำคัญ จึงไม่แสดงผล"
									: "ยังไม่ได้ร่างจากผู้ให้บริการ"}{" "}
							ใช้คำอ่านจากคลังได้ตามเดิม
						</p>
					))}
			</div>
		</section>
	);
}
