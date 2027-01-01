import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState, useCallback, useEffect } from "react";
import { Almanac } from "./Almanac";
import { api, type Today } from "./client";
import { colors, disclaimer } from "./catalog";
import type { RequestData } from "./config";
import type { Profile } from "./engines";
import "@fontsource/anuphan/400.css";
import "@fontsource/anuphan/600.css";
import "@fontsource/noto-serif-thai/600.css";
import "./style.css";
const Admin = lazy(() => import("./Admin"));
const Panel = lazy(() => import("./Panel"));
const initial: Profile = {
	date: "",
	era: "BE",
	time: "",
	certainty: "unknown",
	zone: "Asia/Bangkok",
	province: "",
	dawn: false,
	yun: "",
};
export function App() {
	const [dark, toggle] = useState(false);
	const admin = location.pathname.startsWith("/admin");
	return (
		<div className={dark ? "dark page" : "page"}>
			<header>
				<a href="/" className="brand">
					<svg viewBox="0 0 42 42" aria-hidden="true">
						<circle cx="21" cy="21" r="18" />
						<path d="M21 0Q24 18 42 21Q24 24 21 42Q18 24 0 21Q18 18 21 0Z" />
					</svg>
					ดูดวง
				</a>
				<nav>
					<a href="/" aria-current={!admin ? "page" : undefined}>
						หน้าแรก
					</a>
					<a href="/#help">คู่มือ</a>
					<a aria-current={admin ? "page" : undefined} href="/admin">
						Admin
					</a>
					<button
						type="button"
						className="theme"
						aria-label={dark ? "ใช้พื้นสว่าง" : "ใช้พื้นมืด"}
						onClick={() => toggle(!dark)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="12" cy="12" r="9" />
							<path d="M12 3A9 9 0 0 1 12 21Z" />
						</svg>
					</button>
				</nav>
			</header>
			<main>
				<Suspense fallback={<p>กำลังเปิดหน้า</p>}>
					{admin ? <Admin /> : <Guest />}
				</Suspense>
			</main>
			<footer>
				{disclaimer} <a href="/method.html">ที่มา</a>{" "}
				<a href="/notices.txt">เครดิต</a>
			</footer>
		</div>
	);
}
function Guest() {
	const [today, set] = useState<Today>(),
		[err, error] = useState(""),
		[mode, choose] = useState<RequestData["mode"]>("general"),
		[start, open] = useState(false);
	const [p, setP] = useState<Profile>(() => {
		try {
			return JSON.parse(localStorage.getItem("profile") || "null") ?? initial;
		} catch {
			return initial;
		}
	});
	const refresh = useCallback(() => {
		api<Today>("today")
			.then((x) => {
				set(x);
				if (x.mode) choose(x.mode as RequestData["mode"]);
				error("");
			})
			.catch(() => error("โหลดสิทธิ์ไม่ได้ โปรดลองใหม่"));
	}, []);
	useEffect(() => {
		refresh();
		const sync = () => {
			if (!document.hidden) refresh();
		};
		window.addEventListener("focus", sync);
		const tick = window.setInterval(() => {
			if (
				new Date(Date.now() + 25200000).toISOString().slice(11, 16) === "00:00"
			)
				sync();
		}, 60000);
		if (location.hash === "#help")
			document.getElementById("help")?.scrollIntoView();
		return () => {
			window.clearInterval(tick);
			window.removeEventListener("focus", sync);
		};
	}, [refresh]);
	const over = mode === "overview",
		limit = over ? 1 : (today?.general ?? 5),
		remaining = limit - (today?.used ?? 0);
	const wd = today ? new Date(today.day).getUTCDay() : 0;
	const date = today
		? new Date(today.day).toLocaleDateString("th-TH", {
				dateStyle: "full",
				timeZone: "Asia/Bangkok",
			})
		: "";
	return (
		<>
			{start && today ? (
				<Panel
					{...{ today, mode, p, setP, refresh, remaining }}
					back={() => {
						open(false);
						scrollTo(0, 0);
					}}
				/>
			) : (
				<div className="hero">
					<div className="intro">
						<p className="date" role="status">
							{date || (err ? "" : "กำลังตรวจสิทธิ์วันนี้")}
						</p>
						<h1>
							วันนี้อยากรู้
							<br />
							เรื่องอะไร
						</h1>
						<fieldset className="modes" aria-label="เลือกวิธีอ่าน">
							{(["general", "overview"] as const).map((m, i) => (
								<button
									type="button"
									key={m}
									aria-pressed={mode === m}
									disabled={!!today?.mode && today.mode !== m}
									onClick={() => choose(m)}
								>
									{i ? "ภาพรวม" : "ถามทีละเรื่อง"}{" "}
									<small>{i ? 1 : (today?.general ?? 5)} ครั้ง</small>
								</button>
							))}
						</fieldset>
						<p className="explain">
							{over
								? "อ่านดวงไทย จีน ตะวันตก และเปิดไพ่ด้วยกัน"
								: "ใช้วันเกิดหรือเปิดไพ่ได้เลย"}
						</p>
						<p>
							{today?.mode
								? "วันนี้เหลือ " + remaining + " ครั้ง เลือกโหมดใหม่ได้ตอนเที่ยงคืนเวลาไทย"
								: "เลือกได้วันละแบบ เริ่มนับเมื่อได้รับคำอ่าน รีเซ็ตเที่ยงคืนเวลาไทย"}
						</p>
						{err ? (
							<button type="button" onClick={() => refresh()}>
								{err}
							</button>
						) : remaining ? (
							<button
								type="button"
								className="primary"
								disabled={!today}
								onClick={() => {
									open(true);
									scrollTo(0, 0);
								}}
							>
								{over ? "เริ่มอ่านภาพรวม" : "เริ่มตั้งคำถาม"}{" "}
								<span aria-hidden="true">↗</span>
							</button>
						) : (
							<a href="#help">อ่านคู่มือระหว่างรอ</a>
						)}
					</div>
					<figure>
						<Almanac overview={over} />
						{today && (
							<figcaption>
								<span
									className="swatch"
									style={{ background: today.swatches[wd] }}
								/>
								สีประจำวัน สี{colors[wd][0]}
								{today.swatches[wd] !== colors[wd][1] &&
									" · สีตัวอย่างที่ผู้ดูแลเลือก " + today.swatches[wd]}
							</figcaption>
						)}
					</figure>
				</div>
			)}
			<section id="help">
				<h2>เพิ่งดูดวงครั้งแรก</h2>
				<div>
					<details>
						<summary>ควรเริ่มจากวิธีไหน</summary>
						<p>
							อยากลองโดยไม่บอกวันเกิด เลือกถามทีละเรื่องแล้วเปิดไพ่หนึ่งใบ ถ้ามีวันเกิด
							ลองดูกราฟชีวิตเพื่อทบทวนช่วงที่ผ่านมา
						</p>
					</details>
					<details>
						<summary>ไม่รู้เวลาเกิด ดูอะไรได้บ้าง</summary>
						<p>
							เลือกไม่ทราบเวลาเกิดได้ เราจะเว้นลัคนาและเรือนที่ต้องใช้เวลาเกิด
							ปาจื้อจะแสดงไม่เกินสามเสา
						</p>
					</details>
					<details>
						<summary>ลัคนา ทักษา และปาจื้อคืออะไร</summary>
						<p>
							ลัคนาคือราศีที่ขึ้นทางขอบฟ้าตะวันออก ทักษาจัดดาวตามวันเกิด ส่วนปาจื้อใช้คู่สัญลักษณ์แทนปี
							เดือน วัน และเวลา
						</p>
						{today?.glossary.map((x) => (
							<p key={x.id}>
								{x.title} {x.text}
							</p>
						))}
					</details>
					<details>
						<summary>สิทธิ์และข้อมูลส่วนตัว</summary>
						<p>
							เริ่มวันใหม่เวลา 00:00 น. ในไทย
							เราใช้คุกกี้จำสิทธิ์และเก็บสถานะคำขอกับรหัสไพ่ราวสองวัน
							วันเกิดและคำถามอยู่บนเครื่องนี้ ระบบรับเฉพาะหัวข้อและรหัสผลคำนวณ
						</p>
						<p>{today?.notice}</p>
						<button
							type="button"
							onClick={() => {
								localStorage.removeItem("profile");
								setP(initial);
								open(false);
							}}
						>
							ลบข้อมูลเกิดในเครื่อง
						</button>
					</details>
				</div>
			</section>
		</>
	);
}
createRoot(document.getElementById("root")!).render(<App />);
