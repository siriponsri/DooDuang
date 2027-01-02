import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import {
	useRef,
	lazy,
	Suspense,
	useState,
	useCallback,
	useEffect,
} from "react";
import { SampleBook } from "./Story";
import { Notebook } from "./Notebook";
import { Firmament } from "./Firmament";
import { Seal } from "./Seal";
import { Dao } from "./Dao";
import { InterruptedReading, api, type Receipt, type Today } from "./client";
import { colors, disclaimer, topics } from "./catalog";
import type { RequestData } from "./config";
import type { Profile } from "./engines";
import "@fontsource/sarabun/400.css";
import "@fontsource/sarabun/600.css";
import "@fontsource/sarabun/700.css";
import "./style.css";
import "./edition.css";
import "./folio.css";
import "./reader.css";
import type { SavedReading, Unfinished } from "./Panel";
import { clearSession, readSession, writeSession, type Session } from "./session";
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
	const [dark, toggle] = useState(() => { try { return localStorage.getItem("theme") === "dark"; } catch { return false; } });
	useEffect(() => { try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* unavailable */ } }, [dark]);
	const menu = useRef<HTMLDialogElement>(null);
	const admin = location.pathname.startsWith("/admin");
	return (
		<div className={dark ? "dark page" : "page"}>
			<header>
				<a href="/" aria-label="ดูดวง หน้าแรก" className="brand">
					<span>DOO</span>
					<span>DUANG</span>
				</a>
				<div className="tools">
					<div className="today-color" id="color-day" />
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
					<button
						type="button"
						className="menukey"
						aria-label="เปิดเมนู"
						aria-haspopup="dialog"
						onClick={() => menu.current?.showModal()}
					>
						<svg aria-hidden="true" viewBox="0 0 28 26">
							<path d="M2 6h24M2 13h21M2 20h15" />
						</svg>
					</button>
				</div>
			</header>
			<dialog ref={menu} className="directory" aria-label="เมนูหลัก">
				<button type="button" onClick={() => menu.current?.close()}>
					ปิดเมนู
				</button>
				<nav>
					<a href="/">หน้าแรก</a>
					<button
						type="button"
						onClick={() => {
							menu.current?.close();
							if (admin) location.assign("/#help");
							else document.getElementById("help")?.focus();
						}}
					>
						คู่มือดูดวง
					</button>
					<a href="/method.html">ที่มาของคำอ่าน</a>
					<a href="/admin">ผู้ดูแลระบบ</a>
				</nav>
			</dialog>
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
	const [p, setP] = useState<Profile>(initial);
	const [reports, archive] = useState<SavedReading[]>([]);
	const saved = useRef<Session>({ day: "", reports: [] });
	const screen = useRef("home");
	const navigation = useRef(0);
	const requestAt = useRef(0);
	const [view, setView] = useState("loading");
	const generation = useRef(0);
	const save = useCallback(() => { writeSession(saved.current); }, []);
	const navigate = useCallback((name: string, id?: string, replace = false) => {
		const url = name === "home" ? "/" : "/?view=" + name;
		if (replace) history.replaceState(id ? { id } : {}, "", url);
		else history.pushState(id ? { id } : {}, "", url);
		navigation.current++;
		screen.current = name;
		setView(name);
	}, []);
	const applyView = useCallback((t: Today) => {
		const name = new URLSearchParams(location.search).get("view") || "home";
		const id = history.state?.id || saved.current.opened;
		const entry = saved.current.reports.find((x) => x.q.id === id);
		if (name === "result" && entry) {
			saved.current.opened = entry.q.id; save(); setQuick(entry); choose(entry.q.mode); open(true);
		} else if ((name === "cards" && t.used < t.general) || (name === "birth" && t.overviewUsed < 1)) {
			setQuick(undefined); choose(name === "cards" ? "general" : "overview"); open(true);
		} else { setQuick(undefined); open(false); if (name !== "home") history.replaceState({}, "", "/"); }
		const actual = name === "result" && entry || name === "cards" && t.used < t.general || name === "birth" && t.overviewUsed < 1 ? name : "home";
		if (screen.current !== actual) navigation.current++;
		screen.current = actual; setView(actual);
	}, [save]);
	const openedAt = generation.current;
	const lastDay = useRef("");
	function current(day: string) {
		return openedAt === generation.current && day === lastDay.current;
	}
	function keep(entry: SavedReading) {
		if (!current(entry.q.day)) return false;
		const items = saved.current.reports;
		saved.current.reports = [
				entry,
				...items.filter(
					(x) => x.q.day === entry.q.day && x.q.id !== entry.q.id,
				),
			].slice(0, 6);
		archive(saved.current.reports);
		save();
		return true;
	}
	const refreshSequence = useRef(0);
	const [pending, setPending] = useState<Unfinished>();
	// Concurrent first visits in one tab could install competing guest cookies.
	const establishingGuest = useRef(false);
	const refresh = useCallback(() => {
		if (establishingGuest.current) return;
		establishingGuest.current = !lastDay.current;
		const sequence = ++refreshSequence.current;
		api<Today>("today")
			.then((x) => {
				if (sequence !== refreshSequence.current) return;
				const first = !lastDay.current;
				if (first) {
					saved.current = readSession(x.day) ?? { day: x.day, reports: [] };
					archive(saved.current.reports); setPending(saved.current.pending);
				}
				if (lastDay.current && lastDay.current !== x.day) {
					clearSession(); saved.current = { day: x.day, reports: [] }; archive([]); setPending(undefined); navigate("home", undefined, true);
					generation.current++;
					setQuick(undefined);
					open(false);
					problem("ขึ้นวันใหม่แล้ว เลือกอ่านได้อีกครั้ง");
				}
				lastDay.current = x.day;
				setPending((old) => (old?.q.day === x.day ? old : undefined));
				set(x);
				if (first) applyView(x);
				archive((items) => items.filter((item) => item.q.day === x.day));
				error("");
			})
			.catch(() => {
				if (sequence === refreshSequence.current)
					error("โหลดสิทธิ์ไม่ได้ โปรดลองใหม่");
			})
			.finally(() => {
				establishingGuest.current = false;
			});
	}, [applyView, navigate]);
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
	useEffect(() => {
		if (!today) return;
		const pop = () => applyView(today);
		window.addEventListener("popstate", pop);
		return () => window.removeEventListener("popstate", pop);
	}, [today, applyView]);
	useEffect(() => {
		if (view === "loading") return;
		document.title = (view === "home" ? "ดูดวง" : view === "cards" ? "เปิดไพ่สี่สำรับ" : view === "birth" ? "ภาพรวมจากวันเกิด" : "ผลคำอ่าน") + " | ปฏิทินฟ้าและไพ่";
		const focusHeading = () => {
			const heading = document.querySelector<HTMLElement>("main h1");
			if (!heading) return false;
			heading.tabIndex = -1; heading.style.outline = "none"; heading.focus({ preventScroll: true });
			return true;
		};
		if (focusHeading()) return;
		const observer = new MutationObserver(() => { if (focusHeading()) observer.disconnect(); });
		observer.observe(document.querySelector("main")!, { childList: true, subtree: true });
		return () => observer.disconnect();
	}, [view]);
	const [topic] = useState<RequestData["topic"]>("today"),
		[quick, setQuick] = useState<SavedReading>(),
		[waiting, wait] = useState(false),
		[failed, problem] = useState("");
	function interrupted(item: Unfinished, message: string) {
		if (!current(item.q.day)) return;
		saved.current.pending = item; save();
		setPending(item);
		problem(message);
		open(false);
		refresh();
		scrollTo(0, 0);
	}
	async function receive(item: Unfinished) {
		if (!current(item.q.day)) return;
		try {
			const data = await api<Receipt>("read", item.q);
			if (!current(item.q.day)) return;
			const report = { ...item, data };
			keep(report);
			saved.current.pending = undefined; saved.current.opened = report.q.id; save();
			navigate("result", report.q.id, true);
			setQuick(report);
			choose(item.q.mode);
			open(true);
			setPending(undefined);
			problem("");
			refresh();
			scrollTo(0, 0);
		} catch (e) {
			if (!current(item.q.day)) return;
			if (e instanceof InterruptedReading) interrupted(item, e.message);
			else {
				saved.current.pending = undefined; save();
				setPending(undefined);
				problem(e instanceof Error ? e.message : "อ่านไม่ได้ในขณะนี้");
				refresh();
			}
		}
	}
	async function recover() {
		if (waiting || !pending || today?.day !== pending.q.day) return;
		wait(true);
		try {
			await receive(pending);
		} finally {
			wait(false);
		}
	}
	const over = mode === "overview",
		limit = over ? 1 : (today?.general ?? 5),
		remaining = Math.max(
			0,
			limit - ((over ? today?.overviewUsed : today?.used) ?? 0),
		);
	const wd = today ? new Date(today.day).getUTCDay() : 0;
	const date = today
		? new Date(today.day).toLocaleDateString("th-TH", {
				dateStyle: "full",
				timeZone: "Asia/Bangkok",
			})
		: "";
	return (
		<>
			{view === "loading" && !err ? <p>กำลังตรวจสิทธิ์วันนี้</p> : pending && today?.day === pending.q.day ? (
				<div className="inner recovery">
					<h1>
						{pending.q.mode === "overview"
							? "รับรายงานภาพรวม"
							: pending.q.topic === "today"
								? "รับคำอ่านวันนี้"
								: "รับคำอ่านเรื่อง" + topics[pending.q.topic]}
					</h1>
					<p role="alert">{failed}</p>
					<p>
						ถ้าใช้สิทธิ์ไปแล้ว จะได้ผลเดิมโดยไม่เสียสิทธิ์เพิ่ม ถ้าระบบยังไม่ได้รับคำขอ ครั้งนี้จะใช้ 1
						สิทธิ์
					</p>
					{pending.q.consent && (
						<p>
							คำขอนี้อนุญาตให้ Cloudflare Workers AI เลือกมุมอ่านจากหัวข้อและรหัสผลคำนวณ
						</p>
					)}
					<div className="actions">
						<button
							className="primary"
							type="button"
							onClick={recover}
							disabled={waiting}
						>
							{waiting ? "กำลังรับรายงาน" : "รับรายงานเดิมอีกครั้ง"}
						</button>
						<button
							type="button"
							onClick={() => {
								saved.current.pending = undefined; save();
								setPending(undefined);
								problem("");
								refresh();
							}}
							disabled={waiting}
						>
							ยกเลิกการลองใหม่
						</button>
					</div>
					<small>
						ลองใหม่ได้ในแท็บนี้ก่อนเที่ยงคืนเวลาไทย
						<br />
						โหลดหน้าใหม่แล้วรับผลเดิมได้ หากยกเลิกหรือปิดแท็บจะรับผลเดิมไม่ได้และไม่ได้สิทธิ์คืน
					</small>
				</div>
			) : start && today ? (
				<Panel
					key={today.day}
					{...{
						today,
						mode,
						p,
						setP,
						refresh,
						remaining,
						quick,
						keep,
						interrupted,
					}}
					begin={(item) => { if (current(item.q.day)) { requestAt.current = navigation.current; saved.current.pending = item; save(); } }}
					finish={(entry) => {
						if (!current(today.day)) return;
						saved.current.pending = undefined;
						if (entry && requestAt.current === navigation.current && (screen.current === "cards" || screen.current === "birth")) { saved.current.opened = entry.q.id; navigate("result", entry.q.id, true); }
						save();
					}}
					form={() => navigate(mode === "overview" ? "birth" : "cards", undefined, true)}
					back={() => {
						navigate("home", undefined, true);
						setP(initial);
						open(false);
						setQuick(undefined);
						scrollTo(0, 0);
					}}
				/>
			) : (
				<div className="hero">
					{today &&
						document.getElementById("color-day") &&
						createPortal(
							<>
								<span
									className="swatch"
									style={{ background: today.swatches[wd] }}
								/>
								{today.swatches[wd] === colors[wd][1]
									? "สีวันนี้ สี" + colors[wd][0]
									: "สีวันนี้ตามที่ผู้ดูแลเลือก"}
							</>,
							document.getElementById("color-day") as HTMLElement,
						)}
					<div className="actor">
						<Firmament phase={over ? "overview" : topic} />
						<Dao
							mini
							stage
							pose={
								over
									? 5
									: ["today", "work", "love", "money", "choice"].indexOf(topic)
							}
						/>
						<div className="prop orbit" key={over ? "overview" : topic}>
							<Seal kind={over ? "today" : topic} />
						</div>
					</div>
					<div className="intro">
						<p className="date" role="status">
							{date || (err ? "" : "กำลังตรวจสิทธิ์วันนี้")}
						</p>
						<h1>
							วันนี้อยากดู
							<br />
							แบบไหนดี
						</h1>
						<div className="doorways">
							{(["general", "overview"] as const).map((m, i) => {
								const left = today
									? i
										? 1 - today.overviewUsed
										: today.general - today.used
									: 0;
								return (
									<button
										key={m}
										className="route"
										disabled={!today || left <= 0}
										type="button"
										onClick={() => {
											navigate(m === "overview" ? "birth" : "cards");
											choose(m);
											setP(initial);
											problem("");
											open(true);
											scrollTo(0, 0);
										}}
									>
										<span>
											<b>{i ? "ดูภาพรวมจากวันเกิด" : "เลือกไพ่ด้วยตัวเอง"}</b>
											<small>
												{i ? "รวมหลายศาสตร์ มีไฟล์ PDF" : "สี่สำรับ ไม่ต้องใช้วันเกิด"}
											</small>
										</span>
										<span>
											{today
												? left > 0
													? "เหลือ " + left + " ครั้ง"
													: "พรุ่งนี้"
												: "…"}
											<svg aria-hidden="true" viewBox="0 0 32 24" width="30">
												<path
													d="M1 12H28M19 3L28 12L19 21"
													stroke="currentColor"
													strokeWidth="2"
													fill="none"
												/>
											</svg>
										</span>
									</button>
								);
							})}
							<small>ฟรีทั้งสองแบบ เริ่มนับใหม่เที่ยงคืนเวลาไทย</small>
							{(err || failed) && <p role="alert">{err || failed}</p>}
							{err && (
								<button type="button" onClick={refresh}>
									ลองอีกครั้ง
								</button>
							)}
						</div>
					</div>
				</div>
			)}
			{view !== "loading" && !start && !pending && reports.length > 0 && (
				<section className="shelf">
					<h2>อ่านซ้ำฟรีในแท็บนี้</h2>
					<p>รายการอยู่จนปิดแท็บหรือขึ้นวันใหม่</p>
					<div className="actions">
						{reports.map((entry, i) => (
							<button
								key={entry.q.id}
								type="button"
								onClick={() => {
									saved.current.opened = entry.q.id; save(); navigate("result", entry.q.id);
									setQuick(entry);
									choose(entry.q.mode);
									open(true);
									scrollTo(0, 0);
								}}
							>
								อ่านอีกครั้ง{" "}
								{entry.q.mode === "overview" ? "ภาพรวม" : topics[entry.q.topic]}{" "}
								{reports.length - i}
							</button>
						))}
						<button type="button" onClick={() => { generation.current++; clearSession(); saved.current = { day: today?.day ?? "", reports: [] }; archive([]); setPending(undefined); }}>
							ล้างรายการ
						</button>
					</div>
				</section>
			)}
			{view !== "loading" && !start && !pending && <Notebook />}
			{view !== "loading" && !start && !pending && <SampleBook topic={topic} />}
			<section id="help" tabIndex={-1}>
				<h2>เพิ่งดูดวงครั้งแรก</h2>
				<div>
					<details>
						<summary>ควรเริ่มจากวิธีไหน</summary>
						<p>
							อยากลองโดยไม่บอกวันเกิด เลือกไพ่ด้วยตัวเองได้เลย ถ้ามีวันเกิด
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
							ใช้ได้ทั้งสองแบบ เริ่มวันใหม่เวลา 00.00 น. ในไทย
							เราใช้คุกกี้จำสิทธิ์และเก็บสถานะคำขอกับรหัสไพ่ราวสองวัน
							วันเกิดและคำถามอยู่บนเครื่องนี้ ระบบรับเฉพาะหัวข้อและรหัสผลคำนวณ ผลอ่านวันนี้เก็บในแท็บนี้จนกว่าจะปิดแท็บ
						</p>
						<p>{today?.notice}</p>
						<button
							type="button"
							onClick={() => {
								generation.current++;
								clearSession(); saved.current = { day: today?.day ?? "", reports: [] }; navigate("home", undefined, true);
								try { localStorage.removeItem("profile"); } catch { /* unavailable */ }
								setP(initial);
								archive([]);
								setPending(undefined);
								problem("");
								setQuick(undefined);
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
