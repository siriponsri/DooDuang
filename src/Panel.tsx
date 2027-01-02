import { dateInfo, parsePaste, months } from "./birthDate";
import "./intake.css";
import { CardTable } from "./CardTable";
import { CardResult } from "./CardResult";
import { YearReading } from "./YearReading";
import { useState, useRef } from "react";
import {
	InterruptedReading,
	api,
	binding,
	type Today,
	type Receipt,
} from "./client";
import { advice, askTopics } from "./catalog";
import { bazi, life, normalize, type Profile } from "./engines";
import { spreadSize } from "./deckSizes";
import type { RequestData } from "./config";
export type SavedReading = {
	q: RequestData;
	data: Receipt;
	chart?: ReturnType<typeof life>;
};
export type Unfinished = Omit<SavedReading, "data">;
type Props = {
	interrupted: (reading: Unfinished, message: string) => void;
	begin: (reading: Unfinished) => void;
	finish: (entry?: SavedReading) => void;
	form: () => void;
	quick?: SavedReading;
	keep: (entry: SavedReading) => boolean;
	p: Profile;
	setP: (p: Profile) => void;
	today: Today;
	mode: RequestData["mode"];
	reports: SavedReading[];
	back: () => void;
	refresh: () => void;
};
/** The server only needs to know which two fixed results this birth date gives, never the date. */
function birthChart(p: Profile, day: string) {
	const birth = normalize({ ...p, date: p.date.replace(/-(\d)$/, "-0$1") }, day),
		chart = life(birth);
	return {
		chart,
		facts: {
			life: chart.values[chart.age % 12],
			bazi: "甲乙丙丁戊己庚辛壬癸".indexOf(bazi(birth, "").master),
		},
	};
}
export default function Panel({
	today,
	interrupted,
	begin,
	finish,
	form,
	quick,
	keep,
	mode,
	reports,
	p,
	setP,
	back,
	refresh,
}: Props) {
	const over = mode === "overview";
	const [topic, ask] = useState<RequestData["topic"]>("today"),
		[picks, pickCards] = useState<number[]>([]),
		[busy, wait] = useState(false),
		[err, error] = useState(""),
		[result, show] = useState<SavedReading | undefined>(quick);
	const id = useRef(crypto.randomUUID() as string),
		locked = useRef(false);
	function update(x: Partial<Profile>) {
		setP({ ...p, ...x });
	}
	async function submit() {
		if (locked.current) return;
		locked.current = true;
		wait(true);
		error("");
		try {
			const birth = over ? birthChart(p, today.day) : undefined,
				chart = birth?.chart;
			if (!over && picks.length !== spreadSize)
				throw Error("เลือกไพ่ให้ครบสามใบก่อนเปิด");
			const q: RequestData = {
				...(!over ? { picks } : {}),
				id: id.current,
				binding: await binding(over ? p : {}, id.current),
				day: today.day,
				mode,
				system: over ? "thai" : "cards",
				deck: over ? "" : "tarot",
				count: 1,
				topic,
				consent: false,
				facts: birth?.facts ?? {},
			};
			begin({ chart, q });
			let data: Receipt;
			try {
				data = await api<Receipt>("read", q);
			} catch (e) {
				if (e instanceof InterruptedReading) {
					interrupted({ chart, q }, e.message);
					return;
				}
				finish();
				throw e;
			}
			const entry = { chart, data, q };
			if (!keep(entry)) return;
			finish(entry);
			show(entry);
			refresh();
			scrollTo(0, 0);
		} catch (e) {
			error(
				e instanceof RangeError
					? "ตรวจวันที่และเวลาอีกครั้ง"
					: e instanceof Error
						? e.message
						: "อ่านไม่ได้ในขณะนี้",
			);
		} finally {
			wait(false);
			locked.current = false;
		}
	}
	function nextReading() {
		if (
			quick ||
			!result ||
			today.day !== result.q.day ||
			over
		) {
			back();
			return;
		}
		form();
		show(undefined);
		pickCards([]);
		id.current = crypto.randomUUID();
		scrollTo(0, 0);
	}
	if (result)
		return (
			<div className="in-page">
				<div className="in-bar">
					<button type="button" onClick={back}>
						กลับหน้าแรก
					</button>
					<p aria-live="polite">
						{today.day !== result.q.day && "ขึ้นวันใหม่แล้ว เปิดดูใหม่ได้ที่หน้าแรก"}
					</p>
				</div>
				{result.chart ? (
					<YearReading g={result.chart} day={result.q.day} readings={result.data.readings} />
				) : (
					<CardResult q={result.q} r={result.data} />
				)}
				<button type="button" className="primary in-next" onClick={nextReading}>
					{!over && !quick && today.day === result.q.day
						? "เปิดไพ่เรื่องต่อไป"
						: "กลับหน้าแรก"}
				</button>
			</div>
		);
	const [year = "", month = "", day = ""] = p.date.split("-");
	const date = dateInfo(day, month, year, p.era);
	const seen = reports.filter((x) => x.q.mode === mode && x.q.topic === topic).length,
		whole = topic === "today",
		enough = whole ? advice.overview : advice.topic;
	return (
		<div className="in-page">
			<div className="in-bar">
				<button type="button" disabled={busy} onClick={back}>
					กลับหน้าแรก
				</button>
			</div>
			<form
				className={over ? "in-form in-birth" : "in-form"}
				onSubmit={(e) => {
					e.preventDefault();
					submit();
				}}
				onChange={() => error("")}
			>
				<fieldset disabled={busy}>
					<h1>{over ? "เกิดวันไหน" : "อยากรู้เรื่องไหน"}</h1>
					{over ? (
						<>
							<div className="in-date">
								<label>
									วัน
									<input
										required
										inputMode="numeric"
										placeholder="15"
										value={day}
										aria-describedby="date-status"
										onBlur={(e) => {
											const v = e.currentTarget.value.replace(/\D/g, "");
											if (v) update({ date: [year, month, v.padStart(2, "0")].join("-") });
										}}
										onChange={(e) => {
											const v = e.target.value.replace(/\D/g, "").slice(0, 2);
											update({ date: [year, month, v].join("-") });
											if (v.length === 2 || /^[4-9]$/.test(v))
												document.getElementById("birth-month")?.focus();
										}}
										onPaste={(e) => {
											const pasted = parsePaste(e.clipboardData.getData("text"));
											if (pasted) {
												e.preventDefault();
												update({ date: pasted });
											}
										}}
									/>
								</label>
								<label>
									เดือน
									<select
										id="birth-month"
										required
										value={month}
										onChange={(e) =>
											update({
												date: [year, e.target.value, day ? day.padStart(2, "0") : ""].join("-"),
											})
										}
									>
										<option value="">เลือกเดือน</option>
										{months.map((name, i) => (
											<option key={name} value={String(i + 1).padStart(2, "0")}>
												{name}
											</option>
										))}
									</select>
								</label>
								<label>
									ปี
									<input
										required
										inputMode="numeric"
										placeholder={p.era === "BE" ? "2533" : "1990"}
										maxLength={4}
										value={year}
										aria-describedby="date-status"
										onChange={(e) =>
											update({
												date: [e.target.value.replace(/\D/g, ""), month, day].join("-"),
											})
										}
									/>
								</label>
								<fieldset className="in-pick in-era">
									<legend>ศักราช</legend>
									{(
										[
											["BE", "พ.ศ."],
											["CE", "ค.ศ."],
										] as const
									).map(([value, label]) => (
										<label key={value}>
											<input
												type="radio"
												name="era"
												value={value}
												checked={p.era === value}
												onChange={() => update({ era: value })}
											/>
											<span>{label}</span>
										</label>
									))}
								</fieldset>
							</div>
							<p id="date-status" className="in-status" aria-live="polite">
								{date.message}{" "}
								{date.suggestCE && (
									<button type="button" onClick={() => update({ era: "CE" })}>
										เปลี่ยนเป็น ค.ศ.
									</button>
								)}
							</p>
							<label className="in-time">
								<span>
									เวลาเกิด <small>ไม่รู้ก็เว้นไว้ได้</small>
								</span>
								<input
									type="time"
									value={p.time}
									aria-describedby="time-hint"
									onChange={(e) =>
										update({
											time: e.target.value,
											certainty: e.target.value ? "exact" : "unknown",
											dawn: !!e.target.value,
										})
									}
								/>
							</label>
							<p id="time-hint" className="in-status">
								เกิดก่อนหกโมงเช้า โหรไทยนับเป็นวันก่อนหน้า
							</p>
						</>
					) : (
						<>
							<fieldset className="in-pick in-topics" aria-label="เรื่องที่อยากรู้">
								{(Object.keys(askTopics) as (keyof typeof askTopics)[]).map((x) => (
									<label key={x}>
										<input
											type="radio"
											name="topic"
											value={x}
											checked={topic === x}
											onChange={() => ask(x)}
										/>
										<span>{askTopics[x]}</span>
									</label>
								))}
							</fieldset>
							<CardTable picks={picks} onPick={pickCards} />
						</>
					)}
					<div className="in-go">
						{err && <p role="alert">{err}</p>}
						<button
							type="submit"
							className="primary"
							disabled={busy || (!over && picks.length !== spreadSize)}
						>
							{busy
								? "กำลังเปิดคำทำนาย"
								: err
									? "ลองอีกครั้ง"
									: over
										? "ดูดวง 12 เดือนข้างหน้า"
										: "เปิดไพ่ทั้งสามใบ"}
						</button>
						<p>
							{over ? (
								<>
									{seen >= enough
										? `วันนี้ดูไปแล้ว ${seen} ครั้ง`
										: `ไม่ควรดูเกินวันละ ${enough} ครั้ง`}{" "}
									วันเกิดเดิมได้ผลเดิม
									<br />
									วันเกิดไม่ออกจากเครื่องนี้
								</>
							) : seen >= enough ? (
								<>
									วันนี้ดู{whole ? "ภาพรวม" : "เรื่องนี้"}ไปแล้ว {seen} ครั้ง
									<br />
									ดูซ้ำบ่อยคำตอบจะยิ่งสับสน
								</>
							) : (
								<>
									ไม่ควรดู{whole ? "ภาพรวม" : "เรื่องเดิม"}เกินวันละ {enough} ครั้ง
								</>
							)}
						</p>
					</div>
				</fieldset>
			</form>
		</div>
	);
}
