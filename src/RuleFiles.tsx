import { useState, useRef } from "react";
import { contentEdition, systems, topics, sources } from "./catalog";
import { historical } from "./historical";
import { signs } from "./engines";
import type { Config } from "./config";
import { ruleFile, previewRules, reviewRules } from "./ruleBook";
import { pairs } from "./synthesis";

type Rules = Config["rules"];
function describe(x: Rules[number]) {
	const topic = x.topic === "all" ? "ทุกหัวข้อ" : topics[x.topic];
	const system = x.system === "glossary" ? "คำศัพท์" : systems[x.system];
	const condition =
		x.value === undefined
			? "ทุกค่า"
			: x.system === "life"
				? "ระดับ " + x.value
				: x.system === "bazi"
					? "ดิถี " + "甲乙丙丁戊己庚辛壬癸"[x.value]
					: "อาทิตย์ราศี" + signs[x.value];
	return x.system === "glossary"
		? "คำศัพท์ในหน้าคู่มือ"
		: [topic, system, condition].join(" ");
}
export function RuleFiles({
	draft,
	active,
	revision,
	apply,
}: {
	draft: Rules;
	active: Rules;
	revision: number;
	apply: (rules: Rules) => void;
}) {
	const [text, show] = useState(""),
		[message, tell] = useState(""),
		[query, search] = useState("");
	const sequence = useRef(0);
	const { updates, removed, overlaps } = reviewRules(draft, active);
	let preview: ReturnType<typeof previewRules> | undefined,
		problem = "";
	if (text)
		try {
			preview = previewRules(text, draft);
		} catch (e) {
			problem = (e as Error).message;
		}
	function download() {
		try {
			const url = URL.createObjectURL(
				new Blob([ruleFile(draft, revision)], { type: "application/json" }),
			);
			const a = document.createElement("a");
			a.href = url;
			a.download = "DooDuang-rules-" + revision + ".json";
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 30000);
			tell("ส่งออกฉบับที่กำลังแก้ไขแล้ว");
		} catch {
			tell("ตรวจชื่อ เนื้อหา และที่มาของคำอ่านก่อนส่งออก");
		}
	}
	const results = historical.filter((x) =>
		[x.gloss, x.reflection, x.id, signs[x.sign], x.name, x.page]
			.join(" ")
			.includes(query.trim()),
	);
	const related = pairs.filter((x) => x.join(" ").includes(query.trim()));
	return (
		<>
			<details>
				<summary>ค้นตำราและวิธีเทียบคำอ่าน</summary>
				<label>
					ค้นด้วยดาว ราศี เลขหน้า หรือคำในบทอ่าน
					<input value={query} onChange={(e) => search(e.target.value)} />
				</label>
				<p>
					ฉบับ {contentEdition} พบข้อความจากตำรา {results.length} รายการ
					และคำอ่านที่เทียบกัน {related.length} คู่
				</p>
				<p>
					ใช้เมื่อรู้เวลาเกิดแน่ชัดเท่านั้น การจับคู่ใช้ผังที่คำนวณในปัจจุบัน
					ยังยืนยันไม่ได้ว่าผู้แต่งใช้วิธีคำนวณเดียวกัน
				</p>
				{results.map((x) => (
					<details key={x.id}>
						<summary>
							{x.name}ในราศี{signs[x.sign]}
						</summary>
						<p>{x.gloss}</p>
						<p>คำแนะนำจาก DooDuang {x.reflection}</p>
						<a
							href={sources.book[4] + "#page=" + x.scan}
							target="_blank"
							rel="noreferrer"
						>
							จักรทีปนี หน้า {x.page} ย่อหน้าที่ {x.paragraph} ของราศีนี้ในหน้านี้
						</a>
						<p>
							<small>
								{sources.book[0]} / {x.id}
							</small>
						</p>
					</details>
				))}
				{related.map(([key, kind, a, b, text]) => (
					<p key={key}>
						<b>{kind === "balance" ? "เน้นคนละด้าน" : "ข้อคิดร่วม"}</b> {text}
						<br />
						<small>
							DD-ORIGINAL / pair.{key} ใช้ {a} กับ {b}
						</small>
					</p>
				))}
			</details>
			<details>
				<summary>นำเข้าและส่งออกคำอ่านของผู้ดูแล</summary>
				<p>
					ใช้ไฟล์จากคลังฉบับ {contentEdition} ที่มีเฉพาะบทอ่านของผู้ดูแล ไม่มีบัญชี รหัสผ่าน
					หรือการตั้งค่าโมเดล ไฟล์อาจมีชื่อผู้เขียน ควรเก็บไว้ในที่ปลอดภัย
				</p>
				<button type="button" onClick={download}>
					ส่งออกคำอ่านในร่าง
				</button>
				<label>
					เลือกไฟล์คลังคำอ่าน
					<input
						type="file"
						accept=".json,application/json"
						onChange={async (e) => {
							const f = e.target.files?.[0];
							const id = ++sequence.current;
							e.target.value = "";
							show("");
							tell("");
							if (!f) return;
							if (!f.size || f.size > 128000)
								return tell("เลือกไฟล์ที่มีข้อมูลและขนาดไม่เกิน 128 กิโลไบต์");
							try {
								const data = await f.text();
								if (sequence.current === id) show(data);
							} catch {
								if (sequence.current === id) tell("เปิดไฟล์ไม่ได้");
							}
						}}
					/>
				</label>
				<p role="status">{problem || message}</p>
				{preview && (
					<div>
						<p>
							คลังต้นทาง {preview.edition} คลังปัจจุบัน {contentEdition} ไฟล์อ้างอิงฉบับที่{" "}
							{preview.base} ขณะนี้ใช้ฉบับที่ {revision} เพิ่มได้ {preview.added.length}{" "}
							รายการ ข้ามรายการเดิม {preview.skipped} รายการ
						</p>
						{preview.added.map((x) => (
							<p key={x.id}>
								<b>{x.title}</b> {describe(x)}
								<br />
								{x.text}
								<br />
								ที่มา {x.section}
							</p>
						))}
						<p>เพิ่มในร่างเท่านั้น ตรวจสิทธิ์ของรายการใหม่ทุกข้อก่อนบันทึกและรับรองผลงาน</p>
						<button
							type="button"
							disabled={!preview.added.length}
							onClick={() => {
								if (!preview) return;
								apply(preview.merged);
								show("");
								tell("เพิ่มลงในร่างแล้ว ยังไม่ได้บันทึกหรือเผยแพร่");
							}}
						>
							เพิ่มรายการใหม่ลงในร่าง
						</button>
						<button type="button" onClick={() => show("")}>
							ยกเลิกการนำเข้า
						</button>
					</div>
				)}
			</details>
			<details>
				<summary>
					เทียบกับฉบับที่ใช้อยู่ เพิ่มหรือแก้ {updates.length} ลบ {removed.length}{" "}
					เงื่อนไขซ้อนกัน {overlaps.length} คู่
				</summary>
				{updates.map((x) => {
					const old = active.find((y) => y.id === x.id);
					return (
						<div key={x.id}>
							{old && (
								<p>
									เดิม {old.title} {describe(old)} {old.text} ที่มา {old.section}
								</p>
							)}
							<p>
								ร่าง {x.title} {describe(x)} {x.text} ที่มา {x.section}{" "}
								{x.verified ? "ตรวจสิทธิ์แล้ว" : "รอตรวจสิทธิ์"}
							</p>
						</div>
					);
				})}
				{removed.map((x) => (
					<p key={x.id}>
						ลบ {x.title} {describe(x)}
					</p>
				))}
				{overlaps.length > 0 && (
					<p>สองบทอาจแสดงพร้อมกัน ควรตรวจว่าข้อความขัดกันหรือซ้ำกันหรือไม่</p>
				)}
				{overlaps.map(({ a, b, duplicate }) => (
					<p key={a.id + "." + b.id}>
						{a.title} ({describe(a)}) กับ {b.title} ({describe(b)}){" "}
						{duplicate ? "ข้อความซ้ำกัน" : ""}
					</p>
				))}
			</details>
		</>
	);
}
