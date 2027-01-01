import { useState, useRef } from "react";
import {
	InterruptedReading,
	api,
	binding,
	type Today,
	type Receipt,
} from "./client";
import { topics, guard, systems, deckNames, type System } from "./catalog";
import { provinces, type Profile } from "./engines";
import { situations, intent } from "./reflections";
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
	const [system, select] = useState<System>(over ? "thai" : "cards"),
		[topic, ask] = useState<RequestData["topic"]>("today"),
		[picked, pick] = useState<number | null>(null),
		[question, write] = useState(""),
		[deck, pack] = useState<RequestData["deck"]>("tarot"),
		[count, size] = useState<1 | 3 | 5>(1),
		[save, remember] = useState(false),
		[consent, allow] = useState(false),
		[busy, wait] = useState(false),
		[err, error] = useState("");
	const concern = picked ?? -1;
	const suggestion = intent(topic, question);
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
	const id = useRef(""),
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
				throw Error("ยังอ่านภาพรวมไม่ได้ ลองเลือกวิธีเดียวหรือระบุเวลาเพิ่ม");
			if (save && system !== "cards")
				localStorage.setItem("profile", JSON.stringify(p));
			if (!id.current) id.current = crypto.randomUUID();
			const q = {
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
			let data: Receipt;
			try {
				data = await api<Receipt>("read", q);
			} catch (e) {
				if (e instanceof InterruptedReading) {
					interrupted({ chart, q, concern }, e.message);
					return;
				}
				throw e;
			}
			if (!keep({ chart, data, q, concern })) return;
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
		show(undefined);
		write("");
		pick(null);
		id.current = "";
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
					next={
						remaining > 0 && !over && used > 0 && today.day === result.q.day
							? nextReading
							: undefined
					}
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
	return (
		<div className="inner">
			<button type="button" disabled={busy} onClick={back}>
				กลับไปเลือกใหม่
			</button>
			<h1>{over ? "อ่านภาพรวม" : "ถามทีละเรื่อง"}</h1>
			{over && (
				<p className="formintro">
					กรอกวัน เดือน ปีเกิด เพื่ออ่านรายงานและเก็บเป็น PDF ส่วนที่เหลือเว้นได้
				</p>
			)}
			<form
				onSubmit={(e) => {
					e.preventDefault();
					submit();
				}}
				onChange={() => {
					id.current = "";
					error("");
				}}
			>
				<fieldset disabled={busy}>
					<legend>{over ? "เรื่องที่อยากเน้น" : "อยากทบทวนเรื่องไหน"}</legend>
					<div className="choices">
						{Object.entries(topics).map(([k, v]) => (
							<button
								type="button"
								key={k}
								aria-pressed={topic === k}
								onClick={() => {
									ask(k as typeof topic);
									pick(null);
									id.current = "";
								}}
							>
								{v}
							</button>
						))}
					</div>
					{!over && (
						<>
							<label>
								จดคำถามของคุณ (เว้นได้)
								<textarea
									value={question}
									placeholder="เช่น วันนี้ควรเริ่มจัดการเรื่องไหนก่อน"
									maxLength={220}
									onChange={(e) => {
										write(e.target.value);
										pick(null);
									}}
								/>
								<small>
									จดไว้เตือนตัวเอง ข้อความอยู่ในเครื่องและไม่มีผลกับคำอ่านจนกว่าจะเลือกประเด็น
								</small>
							</label>
							{suggestion >= 0 && picked === null && (
								<button type="button" onClick={() => pick(suggestion)}>
									เลือกเรื่อง{situations[topic][suggestion][0]}
								</button>
							)}
							<label>
								ประเด็นที่อยากอ่าน
								<select
									value={concern}
									onChange={(e) => pick(Number(e.target.value))}
								>
									<option value={-1}>ภาพรวมเรื่อง{topics[topic]}</option>
									{situations[topic].map(([name], i) => (
										<option key={name} value={i}>
											{name}
										</option>
									))}
								</select>
								<small>ถ้าไม่เลือก ระบบจะอ่านตามผลที่ได้เท่านั้น</small>
							</label>
						</>
					)}
					{!over && (
						<>
							<details>
								<summary>ยังไม่รู้ว่าจะอ่านแบบไหนดี</summary>
								<p>เลือกจากข้อมูลที่มี เปลี่ยนใจได้ก่อนกดยืนยัน</p>
								<div className="choices">
									{(
										[
											["cards", "ไม่ใช้วันเกิด เปิดไพ่"],
											["life", "มีแค่วันเกิด กราฟชีวิต"],
											["thai", "รู้เวลาเกิด ผังไทย"],
										] as const
									).map(([s, label]) => (
										<button
											key={s}
											type="button"
											aria-pressed={s === system}
											onClick={() => {
												select(s);
												pack(s === "cards" ? "tarot" : "");
												id.current = "";
												if (s === "life")
													update({
														time: "",
														certainty: "unknown",
														dawn: false,
													});
												if (s === "thai") update({ certainty: "exact" });
											}}
										>
											{label}
										</button>
									))}
								</div>
							</details>
							<label>
								วิธีอ่าน
								<select
									value={system}
									onChange={(e) => {
										const s = e.target.value as System;
										select(s);
										pack(s === "cards" ? "tarot" : "");
									}}
								>
									{Object.entries(systems).map(([k, v]) => (
										<option key={k} value={k}>
											{v}
										</option>
									))}
								</select>
							</label>
							<p>
								{
									{
										cards: "เปิดไพ่ได้เลย ไม่ต้องกรอกวันหรือเวลาเกิด",
										life: "ใช้วันเกิดเพื่อดูกราฟชีวิตและเลข 7 ตัว หากไม่รู้เวลาเกิด ให้เว้นไว้",
										thai: "ใช้วันเกิดเพื่อดูตำแหน่งดาว เพิ่มเวลาและจังหวัดเกิดเพื่อดูลัคนาและเรือน",
										western: "ดูราศีและความสัมพันธ์ของดาว เพิ่มเวลาและเมืองเกิดเพื่อดูลัคนา",
										bazi: "อ่านธาตุจากปฏิทินจีน ถ้าไม่รู้เวลาเกิด ระบบจะเว้นเสาเวลา",
									}[system]
								}
							</p>
						</>
					)}
					{system !== "cards" && (
						<>
							<h2>วันเกิดของคุณ</h2>
							<p>ถ้าจำเวลาไม่ได้ เว้นไว้ได้ เราจะอ่านเฉพาะส่วนที่ข้อมูลพอ</p>
							<div className="datefields">
								{["วัน", "เดือน", "ปี"].map((name, i) => (
									<label key={name}>
										{name}
										<input
											required
											inputMode="numeric"
											placeholder={
												["15", "05", p.era === "BE" ? "2533" : "1990"][i]
											}
											maxLength={i === 2 ? 4 : 2}
											value={[day, month, year][i]}
											onChange={(e) => {
												const a = [year, month, day];
												a[2 - i] = e.target.value.replace(/\D/g, "");
												update({ date: a.join("-") });
											}}
											onBlur={() => {
												if (day && month)
													update({
														date: [
															year,
															month.padStart(2, "0"),
															day.padStart(2, "0"),
														].join("-"),
													});
											}}
										/>
									</label>
								))}
								<label>
									ศักราช
									<select
										value={p.era}
										onChange={(e) =>
											update({ era: e.target.value as Profile["era"] })
										}
									>
										<option value="BE">พ.ศ.</option>
										<option value="CE">ค.ศ.</option>
									</select>
								</label>
							</div>
							<details>
								<summary>เพิ่มเวลาและจังหวัดเกิดเพื่อดูลัคนา</summary>
								<div className="fields">
									<label>
										เวลาเกิด
										<select
											value={p.certainty}
											onChange={(e) =>
												update({
													certainty: e.target.value as Profile["certainty"],
													time: "",
												})
											}
										>
											<option value="unknown">ไม่ทราบเวลา</option>
											<option value="exact">ทราบเวลา</option>
											<option value="approx">รู้คร่าว ๆ</option>
										</select>
									</label>
									{p.certainty !== "unknown" && (
										<label>
											เวลาในพื้นที่เกิด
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
							</details>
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
							<label>
								<input
									type="checkbox"
									checked={save}
									onChange={(e) => remember(e.target.checked)}
								/>
								จำวันเกิดในเครื่องนี้
							</label>
						</>
					)}
					<details>
						<summary>เลือกสำรับและจำนวนไพ่เอง</summary>
						<div className="fields">
							<label>
								สำรับไพ่
								<select
									value={deck}
									onChange={(e) => pack(e.target.value as typeof deck)}
								>
									{!over && system !== "cards" && (
										<option value="">ไม่เปิดไพ่</option>
									)}
									{Object.entries(deckNames).map(([k, v]) => (
										<option key={k} value={k}>
											{v}
										</option>
									))}
									{today.custom && <option value="custom">สำรับของผู้ดูแล</option>}
								</select>
							</label>
							{deck && (
								<label>
									จำนวนไพ่
									<select
										value={count}
										onChange={(e) => size(+e.target.value as 1 | 3 | 5)}
									>
										{[1, 3, 5].map((n) => (
											<option value={n} key={n}>
												{n} ใบ
											</option>
										))}
									</select>
								</label>
							)}
						</div>
					</details>
					{today.ai && (
						<label>
							<input
								type="checkbox"
								checked={consent}
								onChange={(e) => allow(e.target.checked)}
							/>
							ยินยอมให้ Cloudflare Workers AI ช่วยเลือกมุมอ่านจากหัวข้อและรหัสผลคำนวณ
							ไม่มีวันเกิดหรือข้อความคำถาม
						</label>
					)}
					<p>
						ครั้งนี้ใช้ 1 สิทธิ์{" "}
						{over
							? "อ่านภาพรวมได้วันละครั้ง ยังใช้สิทธิ์ถามรายเรื่องแยกได้"
							: "สิทธิ์ภาพรวมแยกจากการถามทีละเรื่อง"}{" "}
						เหลือ {remaining} ครั้งก่อนยืนยัน
					</p>
					{err && <p role="alert">{err}</p>}
					<button
						type="submit"
						className="primary"
						disabled={!remaining || busy}
					>
						{busy
							? "กำลังจัดคำอ่าน"
							: err && id.current
								? "ลองรับผลเดิม"
								: "ยืนยันและดูคำอ่าน"}
					</button>
				</fieldset>
			</form>
		</div>
	);
}
