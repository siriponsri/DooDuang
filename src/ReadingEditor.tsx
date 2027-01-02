import { useState } from "react";
import { months } from "./birthDate";
import { cardTitle } from "./cardNames";
import { dayKey } from "./policy";
import { when } from "./predictions";
import type { Readings } from "./predictions/edited";
import { cardFields, fromForm, originals, readingError, toForm, yearFields } from "./readings";
import { TarotCard } from "./TarotCard";
import "./reading-editor.css";

const groups = {
	major: "ไพ่ชุดใหญ่",
	wands: "ไม้เท้า",
	cups: "ถ้วย",
	swords: "ดาบ",
	pentacles: "เหรียญ",
};
const keys = [...originals.keys()];
const cards = [...new Set(keys.map((k) => k.split("/")[0]))].filter((id) => id !== "year");
const years = Array.from({ length: 12 }, (_, i) => i + 1);
const title = (id: string) => cardTitle("tarot", { id, name: "" });
const names = months.join("|");

/** Lets the owner paste a line straight from the site: real dates become the codes used in the stored text. */
function plain(text: string) {
	return text
		.replace(/\s+/g, " ")
		.trim()
		.replace(new RegExp(`วันที่ \\d+ (${names})|(ต้น|กลาง|ปลาย)เดือน(${names})`), "{d}")
		.replace(new RegExp(names), "{m}");
}
function place(key: string) {
	const [id, side, i] = key.split("/");
	return id === "year"
		? `ดวง 12 เดือน ระดับ ${side} ${yearFields[+i - 1]}`
		: `${title(id)}${side === "1" ? " กลับหัว" : ""} ${cardFields[+i - 1]}`;
}

export function ReadingEditor({
	readings,
	onChange,
}: {
	readings: Readings;
	onChange: (x: Readings) => void;
}) {
	const [id, open] = useState(cards[0]),
		[side, turn] = useState("0"),
		[query, search] = useState("");
	const year = id === "year";
	const now = (key: string) => readings[key] ?? originals.get(key) ?? "";
	const mark = (prefix: string) => {
		const n = Object.keys(readings).filter((k) => k.startsWith(prefix + "/")).length;
		return n ? ` (แก้แล้ว ${n} ช่อง)` : "";
	};
	const words = plain(fromForm(query));
	const searching = words.length > 1;
	const hits = searching
		? keys.filter((k) => (place(k) + " " + now(k)).includes(words))
		: Object.keys(readings);
	const day = dayKey();
	const sample = {
		"{d}": year ? "" : when(id, 0, day),
		"{m}": months[Number(day.slice(5, 7)) - 1],
	};
	function write(key: string, text: string) {
		const { [key]: _, ...rest } = readings;
		onChange(text === originals.get(key) ? rest : { ...rest, [key]: text });
	}
	return (
		<div className="re">
			<label>
				ค้นจากข้อความที่เห็นบนเว็บ
				<input
					type="search"
					value={query}
					onChange={(e) => search(e.target.value)}
					aria-describedby="re-found"
				/>
			</label>
			<p id="re-found" aria-live="polite">
				{searching
					? hits.length
						? `พบ ${hits.length} ช่อง${hits.length > 8 ? " แสดง 8 ช่องแรก พิมพ์เพิ่มเพื่อให้แคบลง" : ""}`
						: "ไม่พบข้อความนี้ ลองพิมพ์ให้สั้นลง"
					: hits.length
						? `แก้ไว้แล้ว ${hits.length} ช่อง`
						: "คัดลอกประโยคจากหน้าผลทำนายมาวางได้เลย หรือเลือกไพ่ด้านล่าง"}
			</p>
			{hits.length > 0 && (
				<ul className="re-hits">
					{hits.slice(0, searching ? 8 : undefined).map((k) => (
						<li key={k}>
							<button
								type="button"
								onClick={() => {
									const [group, n] = k.split("/");
									open(group);
									turn(n);
									requestAnimationFrame(() => document.getElementById("re/" + k)?.focus());
								}}
							>
								<b>{place(k)}</b>
								<span>{toForm(now(k))}</span>
							</button>
						</li>
					))}
				</ul>
			)}
			<div className="fields">
				<label>
					คำทำนายที่จะแก้
					<select
						value={id}
						onChange={(e) => {
							open(e.target.value);
							turn(e.target.value === "year" ? "1" : "0");
						}}
					>
						<option value="year">ดวง 12 เดือน{mark("year")}</option>
						{Object.entries(groups).map(([group, label]) => (
							<optgroup key={group} label={label}>
								{cards
									.filter((x) => x.startsWith(group))
									.map((x) => (
										<option key={x} value={x}>
											{title(x)}
											{mark(x)}
										</option>
									))}
							</optgroup>
						))}
					</select>
				</label>
				<label>
					{year ? "ระดับของปีในกราฟชีวิต" : "ด้านของไพ่"}
					<select value={side} onChange={(e) => turn(e.target.value)}>
						{year ? (
							years.map((n) => (
								<option key={n} value={n}>
									{n} {now(`year/${n}/1`)}
									{mark("year/" + n)}
								</option>
							))
						) : (
							<>
								<option value="0">ตั้งตรง{mark(id + "/0")}</option>
								<option value="1">กลับหัว{mark(id + "/1")}</option>
							</>
						)}
					</select>
				</label>
			</div>
			<div className={year ? undefined : "re-body"}>
				{!year && <TarotCard id={id} reversed={side === "1"} />}
				<div>
					{(year ? yearFields : cardFields).map((label, i) => {
						const key = `${id}/${side}/${i + 1}`,
							text = now(key),
							token = originals.get(key)?.match(/\{[dm]\}/)?.[0] as
								| keyof typeof sample
								| undefined,
							error = readingError(key, text);
						return (
							<div className="re-field" key={key}>
								<label htmlFor={"re/" + key}>{label}</label>
								<textarea
									id={"re/" + key}
									rows={2}
									value={toForm(text)}
									aria-invalid={!!error}
									aria-describedby={"re-note/" + key}
									onChange={(e) => write(key, fromForm(e.target.value))}
								/>
								<div id={"re-note/" + key}>
									{error ? (
										<p className="re-error">{error}</p>
									) : (
										token && <p>ผู้อ่านจะเห็น: {text.replace(token, sample[token])}</p>
									)}
									{key in readings && <p>ข้อความเดิม: {toForm(originals.get(key) ?? "")}</p>}
								</div>
								{key in readings && (
									<button type="button" onClick={() => write(key, originals.get(key) ?? "")}>
										กลับไปใช้ข้อความเดิม
									</button>
								)}
							</div>
						);
					})}
				</div>
			</div>
			<p>
				{year
					? "เดือนในคำทำนายคำนวณจากกราฟชีวิตของแต่ละคน จึงแก้ได้เฉพาะข้อความ"
					: "วันที่ในคำทำนายและหัวเรื่องใหญ่สุดของหน้าผล เว็บคิดจากไพ่ที่เปิดได้ จึงแก้จากหน้านี้ไม่ได้"}
			</p>
		</div>
	);
}
