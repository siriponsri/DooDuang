import { dateInfo, parsePaste, months } from "./birthDate";
import "./intake.css";
import { Dao } from "./Dao";
import { CardTable } from "./CardTable";
import { resolveQuestion } from "./search";
import { useState, useRef } from "react";
import {
	InterruptedReading,
	api,
	binding,
	type Today,
	type Receipt,
} from "./client";
import { guard } from "./catalog";
import { provinces, type Profile } from "./engines";

import { Reading, compute } from "./reading";
import type { RequestData } from "./config";
import type { Choice } from "./DeepReading";
export type SavedReading = {
	selection?: Choice;
	q: RequestData;
	data: Receipt;
	chart?: ReturnType<typeof compute>;
	concern?: number;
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
	remaining: number;
	back: () => void;
	refresh: () => void;
};
export default function Panel({
	today,
	interrupted,
	begin,
	finish,
	form,
	quick,
	keep,
	mode,
	remaining,
	p,
	setP,
	back,
	refresh,
}: Props) {
	const over = mode === "overview",
		used = over ? today.overviewUsed : today.used;
	const system = over ? "thai" : "cards";
	const [question, write] = useState(""),
		[choice, setChoice] = useState<string>(),
		[picks, pickCards] = useState<number[]>([]),
		[consent, allow] = useState(false),
		[busy, wait] = useState(false),
		[err, error] = useState("");
	const matches = resolveQuestion(question);
	const hit =
		choice === "skip"
			? undefined
			: matches.length === 1
				? matches[0]
				: matches.find((x) => x.id === choice);
	const topic = hit?.topic ?? "today",
		concern = hit?.index ?? -1;
	const deck = over ? "" : "tarot",
		count = 1 as const;
	const [result, show] = useState<
		| undefined
		| {
				data: Receipt;
				chart: ReturnType<typeof compute>;
				q: RequestData;
				concern: number;
				selection?: Choice;
		  }
	>(() =>
		quick
			? {
					...quick,
					chart: quick.chart ?? compute(p, quick.q.day, "cards", false),
					concern: quick.concern ?? -1,
				}
			: undefined,
	);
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
			const stop =
				guard(question) ||
				(today.blocked.some((x) => question.includes(x))
					? "ลองเปลี่ยนเป็นคำถามเพื่อทบทวนตัวเอง"
					: "");
			if (stop) throw Error(stop);
			const chart = compute(p, today.day, system, over);
			if (over && Object.keys(chart.facts).length < 2)
				throw Error("ยังอ่านภาพรวมไม่ได้ ลองระบุเวลาเพิ่มหากทราบ");
			if (!over && picks.length !== 4) throw Error("เลือกไพ่ให้ครบสี่ใบก่อนเปิด");
			if (matches.length > 1 && !choice) throw Error("เลือกเรื่องที่ต้องการอ่านก่อน");
			if (!id.current) id.current = crypto.randomUUID();
			const q: RequestData = {
				...(!over ? { picks } : {}),
				id: id.current,
				binding: await binding(system === "cards" ? {} : p, id.current),
				day: today.day,
				mode,
				system,
				deck,
				count,
				topic,
				consent,
				facts: chart.facts,
			};
			begin({ chart, q, concern });
			let data: Receipt;
			try {
				data = await api<Receipt>("read", q);
			} catch (e) {
				if (e instanceof InterruptedReading) {
					interrupted({ chart, q, concern }, e.message);
					return;
				}
				finish();
				throw e;
			}
			if (!keep({ chart, data, q, concern })) return;
			finish({ chart, data, q, concern });
			show({ chart, data, q, concern });
			refresh();
			scrollTo(0, 0);
		} catch (e) {
			error(
				e instanceof RangeError
					? "ตรวจวันที่และเวลาอีกครั้ง ระบบไม่รับเวลาที่ซ้ำหรือข้ามช่วงปรับนาฬิกา"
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
		if (quick) {
			back();
			return;
		}
		if (
			!result ||
			used === 0 ||
			today.day !== result.q.day ||
			over ||
			remaining <= 0
		) {
			back();
			return;
		}
		form();
		show(undefined);
		write("");
		setChoice(undefined);
		pickCards([]);
		id.current = crypto.randomUUID();
		allow(false);
		scrollTo(0, 0);
	}
	if (result)
		return (
			<div className="inner">
				<div className="returnbar">
					<button type="button" onClick={back}>
						กลับหน้าแรก
					</button>
					<p aria-live="polite">
						{today.day !== result.q.day
							? "ขึ้นวันใหม่แล้ว กลับหน้าแรกเพื่อเลือกวิธีอ่าน"
							: used === 0
								? "กำลังตรวจสิทธิ์ที่เหลือ"
								: "วันนี้เหลือ " + remaining + " ครั้ง"}
					</p>
				</div>
				<Reading
					{...result}
					onSelectReading={(selection) => {
						const updated = { ...result, selection };
						show(updated);
						keep(updated);
					}}
					swatches={result.data.swatches}
				/>
				<button type="button" className="primary" onClick={nextReading}>
					{remaining && !over && used > 0 && today.day === result.q.day
						? "ถามเรื่องต่อไป"
						: "กลับหน้าแรก"}
				</button>
			</div>
		);
	const [year = "", month = "", day = ""] = p.date.split("-");
	const date = dateInfo(day, month, year, p.era);
	return (
		<div className="inner intake">
			<button type="button" disabled={busy} onClick={back}>
				กลับไปเลือกใหม่
			</button>

			<form
				className={over ? "ask-form overview-form" : "ask-form"}
				onSubmit={(e) => {
					e.preventDefault();
					submit();
				}}
				onChange={() => error("")}
			>
				<fieldset disabled={busy}>
					<div className="question-column">
						<div className="ask-head">
							<h1>{over ? "ภาพรวมจากวันเกิด" : "เปิดไพ่สี่สำรับ"}</h1>
							<Dao mini pose={over ? 5 : picks.length} />
						</div>
						<label className="question-label">
							อยากถามเรื่องอะไร <small>เว้นไว้ได้</small>
							<textarea
								aria-describedby="question-hint question-match"
								autoComplete="off"
								value={question}
								maxLength={220}
								rows={2}
								placeholder={
									over
										? "เช่น ควรขอเปลี่ยนทีมไหม"
										: "เช่น ถ้าเป็นฝ่ายทักก่อนเสมอ ควรทำอย่างไร"
								}
								onChange={(e) => {
									write(e.target.value);
									setChoice(undefined);
								}}
							/>
						</label>
						<small id="question-hint">คำถามอยู่ในเครื่องนี้ ไม่ต้องใส่ชื่อ</small>
						<div
							role="status"
							id="question-match"
							className={matches.length === 1 ? "match one" : "match"}
						>
							{matches.length === 1 && (
								<>
									{choice === "skip" ? (
										"อ่านแบบไม่เจาะจง"
									) : (
										<>
											อ่านเรื่อง <b>{matches[0].name}</b>
										</>
									)}{" "}
									<button
										type="button"
										aria-pressed={choice === "skip"}
										onClick={() =>
											setChoice(choice === "skip" ? undefined : "skip")
										}
									>
										{choice === "skip" ? "ใช้หัวข้อนี้อีกครั้ง" : "ข้ามหัวข้อนี้"}
									</button>
								</>
							)}
							{matches.length > 1 && (
								<>
									<p>อยากให้ตอบเรื่องไหนก่อน</p>
									{matches.map((x) => (
										<button
											type="button"
											key={x.id}
											aria-pressed={choice === x.id}
											onClick={() => setChoice(x.id)}
										>
											{x.name}
										</button>
									))}
									<button
										type="button"
										aria-pressed={choice === "skip"}
										onClick={() => setChoice("skip")}
									>
										อ่านแบบไม่เจาะจง
									</button>
								</>
							)}
							{question.trim() &&
								!matches.length &&
								(guard(question) ||
									"ยังจับประเด็นไม่ได้ ลองเปลี่ยนคำหรืออ่านแบบไม่เจาะจงได้")}
						</div>
					</div>
					<div className="reading-column">
						{!over ? (
							<CardTable picks={picks} onPick={pickCards} />
						) : (
							<>
								<h2>วันเกิดของคุณ</h2>
								<p>ใช้แค่วันเดือนปีก็ได้ ถ้ารู้เวลาเกิดจะอ่านได้ละเอียดขึ้น</p>
								<div className="datefields">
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
												const pasted = parsePaste(
													e.clipboardData.getData("text"),
												);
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
											aria-label="เดือน"
											required
											value={month}
											onChange={(e) =>
												update({
													date: [
														year,
														e.target.value,
																				day ? day.padStart(2, "0") : "",
													].join("-"),
												})
											}
										>
											<option value="">เลือกเดือน</option>
											{months.map((name, i) => (
												<option
													key={name}
													value={String(i + 1).padStart(2, "0")}
												>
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
													date: [
														e.target.value.replace(/\D/g, ""),
														month,
														day,
													].join("-"),
												})
											}
										/>
									</label>
								</div>
								<fieldset className="era-choice">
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
											{label}
										</label>
									))}
								</fieldset>
								<p id="date-status" className="date-status" aria-live="polite">
									{date.message}{" "}
									{date.suggestCE && (
										<button type="button" onClick={() => update({ era: "CE" })}>
											เปลี่ยนเป็น ค.ศ.
										</button>
									)}
								</p>
								<div>
									<div className="fields">
										<fieldset className="time-choice">
											<legend>เวลาเกิด</legend>
											{(
												[
													["unknown", "ไม่ทราบเวลา"],
													["exact", "ทราบเวลา"],
													["approx", "รู้คร่าว ๆ"],
												] as const
											).map(([value, label]) => (
												<label key={value}>
													<input
														type="radio"
														name="certainty"
														value={value}
														checked={p.certainty === value}
														onChange={() =>
															update({ certainty: value, time: "" })
														}
													/>
													{label}
												</label>
											))}
										</fieldset>
										{p.certainty !== "unknown" && (
											<label>
												เวลาในพื้นที่เกิด (24 ชั่วโมง)
												<input
													required
													type="time"
													value={p.time}
													onChange={(e) => update({ time: e.target.value })}
												/>
											</label>
										)}
										{p.zone === "Asia/Bangkok" && (
											<label>
												จังหวัดเกิด (เว้นได้)
												<select
													value={p.province}
													onChange={(e) => update({ province: e.target.value })}
												>
													<option value="">ไม่ระบุ</option>
													{provinces.map((x) => (
														<option key={x.provinceCode} value={x.provinceCode}>
															{x.province}
														</option>
													))}
												</select>
											</label>
										)}
									</div>
								</div>
								<details>
									<summary>เขตเวลาและวิธีนับวัน</summary>
									<label>
										เขตเวลาเกิด
										<select
											value={p.zone}
											onChange={(e) =>
												update({ zone: e.target.value, province: "" })
											}
										>
											{Intl.supportedValuesOf("timeZone").map((x) => (
												<option key={x}>{x}</option>
											))}
										</select>
									</label>
									<label>
										<input
											type="checkbox"
											checked={p.dawn}
											disabled={p.certainty !== "exact"}
											onChange={(e) => update({ dawn: e.target.checked })}
										/>
										กราฟชีวิตนับก่อน 06:00 น. เป็นวันก่อน
									</label>
									<label>
										ปาจื้อ รอบสิบปี
										<select
											value={p.yun}
											onChange={(e) =>
												update({ yun: e.target.value as Profile["yun"] })
											}
										>
											<option value="">ไม่คำนวณ</option>
											<option value="0">สูตรหญิง</option>
											<option value="1">สูตรชาย</option>
										</select>
									</label>
								</details>
							</>
						)}
						<div className="checkout">
							{today.ai && (
								<label>
									<input
										type="checkbox"
										checked={consent}
										onChange={(e) => allow(e.target.checked)}
									/>
									ให้ Cloudflare Workers AI ช่วยเลือกมุมอ่านจากหัวข้อและผลคำนวณ
									โดยไม่ส่งวันเกิดหรือคำถาม
								</label>
							)}
							<p>
								{over
									? "ใช้สิทธิ์ภาพรวม 1 ครั้ง สิทธิ์เปิดไพ่ยังอยู่เท่าเดิม"
									: "เปิดไพ่ครบสี่ใบใช้ 1 ครั้ง วันนี้เหลือ " + remaining + " ครั้ง"}
							</p>
							{err && <p role="alert">{err}</p>}
							<button
								type="submit"
								className="primary"
								disabled={
									!remaining ||
									busy ||
									(!over && picks.length !== 4) ||
									!!guard(question) ||
									(matches.length > 1 && !choice)
								}
							>
								{busy
									? "กำลังจัดคำอ่าน"
									: err
										? "ลองรับผลเดิม"
										: over
											? "ดูรายงานภาพรวม"
											: "เปิดไพ่ทั้งสี่ใบ"}
							</button>
						</div>
					</div>
				</fieldset>
			</form>
		</div>
	);
}
