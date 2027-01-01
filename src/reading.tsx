import { Emblem } from "./Emblem";
import { cases } from "./interpretations";
import { spreadDecks as four } from "./deckSizes";
import {
	lunarWindow,
	graphReading,
	explainColumn,
	folioMatches,
} from "./almanacKnowledge";
import type { Topic } from "./reflections";
import { DeepReading, selected, type Choice } from "./DeepReading";
import { perspective, citation } from "./interpretations";
import { Dao } from "./Dao";
import { KeepPage } from "./Notebook";
import type { Page } from "./savedText";
import { Story, Guide } from "./Story";
import { advice } from "./interpretations/voice";
import { retrieve } from "./reflections";
import { synthesize } from "./synthesis";
import { thaiFocus } from "./thaiFocus";
import { thaiNotes } from "./thaiNotes";
import { useState } from "react";
import {
	thai,
	life,
	western,
	bazi,
	normalize,
	signs,
	symbol,
	type Profile,
} from "./engines";
import {
	contentEdition,
	sources,
	sourceEdition,
	evidence,
	systems,
	deckNames,
	topics,
	colors,
	disclaimer,
	type Source,
	type System,
} from "./catalog";
import { api, type Receipt } from "./client";
import type { RequestData } from "./config";
export function compute(
	p: Profile,
	day: string,
	system: System,
	overview: boolean,
) {
	const birth = system === "cards" && !overview ? null : normalize(p, day);
	const use = (s: System) => !!birth && (overview || system === s);
	const th =
		birth && use("thai") && birth.zone === "Asia/Bangkok" ? thai(birth) : null;
	const moon =
		birth && th
			? lunarWindow(
					birth.d.toZonedDateTime(birth.zone).epochMilliseconds,
					birth.d.add({ days: 1 }).toZonedDateTime(birth.zone)
						.epochMilliseconds,
				)
			: null;
	const folios = th && birth?.exact ? folioMatches(th.points) : [];
	const gr =
		birth && use("life") && birth.zone === "Asia/Bangkok" && birth.dayKnown
			? life(birth)
			: null;
	const cn = birth && use("bazi") ? bazi(birth, p.yun) : null;
	const we = birth && use("western") ? western(birth) : null;
	const facts: RequestData["facts"] = {};
	const thaiSun = th?.points.find((x) => x.name === "อาทิตย์");
	if (thaiSun) facts.thai = thaiSun.sign;
	if (gr) facts.life = gr.values[gr.age % 12];
	if (cn) facts.bazi = "甲乙丙丁戊己庚辛壬癸".indexOf(cn.master);
	if (we) {
		const sun = we.points.find((x) => x.name === "อาทิตย์");
		if (sun) facts.western = sun.sign;
	}
	if (!overview && system !== "cards" && !(system in facts))
		throw Error("ข้อมูลยังไม่พอสำหรับวิธีนี้ ลองเลือกปาจื้อหรือเปิดไพ่");
	return {
		th,
		moon,
		folios,
		gr,
		cn,
		we,
		facts,
		digit: symbol(birth?.d.toString() ?? day, day),
		weekday: birth ? birth.d.dayOfWeek % 7 : null,
		exact: birth?.exact,
		place: birth?.place?.province,
		dawn: p.dawn,
		zone: p.zone,
	};
}
type Chart = ReturnType<typeof compute>;
function lifeSources(g: NonNullable<Chart["gr"]>): Source[] {
	return g.cycle.length
		? ["thai", "life", "graph", "ruler", "cycle", "sub"]
		: ["thai", "life", "graph"];
}
const prompts = [
	"มีเรื่องไหนที่คุณอยากเริ่มเอง",
	"อะไรที่อยากรักษาไว้",
	"มีใครที่คุณอยากแลกเปลี่ยนความคิดด้วย",
	"ตรงไหนที่ทำให้คุณรู้สึกปลอดภัย",
	"คุณอยากให้ใครเห็นผลงานชิ้นไหน",
	"ขั้นตอนไหนที่ทำให้ง่ายขึ้นได้",
	"จะปรับข้อตกลงอย่างไรให้ทั้งสองฝ่ายสบายใจ",
	"เรื่องไหนที่คุณยังอยากเข้าใจให้ลึกขึ้น",
	"ถ้ามองไกลออกไป คุณอยากไปทางไหน",
	"เป้าหมายไหนที่ค่อย ๆ ทำได้ทุกวัน",
	"ใครช่วยให้คุณเห็นทางเลือกใหม่ได้บ้าง",
	"คุณอยากพักจากเรื่องอะไรสักครู่",
];

export function Evidence({
	ids,
	v,
	system,
}: {
	ids: Source[];
	v: number;
	system: string;
}) {
	return (
		<details>
			<summary>ที่มาและวิธีอ่าน</summary>
			{[...new Set([...ids, "original" as const])].map((id) => {
				const e = evidence(id, v, system);
				return (
					<p key={id}>
						<a href={e.uri} target="_blank" rel="noreferrer">
							{e.title}
						</a>{" "}
						({e.creator})<br />
						{e.section}
						<br />
						<small>
							{e.source_id} / {e.system_id} / {e.school_id} / {e.rule_id} /{" "}
							{e.engine_version} / เนื้อหา {e.content_version} / การตั้งค่าฉบับ{" "}
							{e.configuration_revision}
						</small>
					</p>
				);
			})}
		</details>
	);
}
function Wheel({ points }: { points: NonNullable<Chart["th"]>["points"] }) {
	const [s, set] = useState(points[0].sign);
	return (
		<div className="wheelgrid">
			<div className="wheel">
				<svg viewBox="0 0 360 360" aria-hidden="true">
					<path
						className="orbit-mark"
						style={{ transform: "rotate(" + -30 * s + "deg)" }}
						d="M134.4 10 A176 176 0 0 1 225.6 10 L206.7 80.5 A103 103 0 0 0 153.3 80.5Z"
						fill="var(--focus)"
						fillOpacity=".17"
						stroke="var(--focus)"
						strokeWidth="1.8"
					/>
					<circle cx="180" cy="180" r="178" />
					<circle
						cx="180"
						cy="180"
						r="171"
						strokeDasharray="1 4.97"
						strokeWidth="3"
					/>
					{points.map((p) => {
						const list = points.filter((x) => x.sign === p.sign);
						const offset = (list.indexOf(p) - (list.length - 1) / 2) * 0.08;
						const angle = (-p.sign * Math.PI) / 6 + offset;
						return (
							<circle
								key={p.name}
								cx={180 + 94 * Math.sin(angle)}
								cy={180 - 94 * Math.cos(angle)}
								r={p.sign === s ? 4 : 2.7}
								fill={p.sign === s ? "var(--focus)" : "var(--accent)"}
								stroke="var(--wash)"
							/>
						);
					})}
					<circle cx="180" cy="180" r="103" />
					{Array.from({ length: 12 }, (_, i) => (
						<path
							key={String(i)}
							d="M180 2V77"
							transform={"rotate(" + (i * 30 - 15) + " 180 180)"}
						/>
					))}
					<circle cx="180" cy="180" r="82" />
					<circle cx="180" cy="180" r="75" strokeDasharray="1 6.85" />
				</svg>
				<strong>
					{signs[s]}
					<small style={{ display: "block", fontSize: "0.72em" }}>
						{points.filter((p) => p.sign === s).length} ดวง
					</small>
				</strong>
				{signs.map((x, i) => (
					<button
						type="button"
						key={x}
						style={{
							left: 50 + 39 * Math.sin((-i * Math.PI) / 6) + "%",
							top: 50 - 39 * Math.cos((i * Math.PI) / 6) + "%",
						}}
						aria-pressed={i === s}
						onClick={() => set(i)}
					>
						{x}
						<small>{points.filter((p) => p.sign === i).length || ""}</small>
					</button>
				))}
			</div>
			<div className="wheel-info">
				<h3>ราศี{signs[s]}</h3>
				<p>แตะราศีเพื่อดูดาวในตำแหน่งนั้น</p>
				<div aria-live="polite">
					{points
						.filter((x) => x.sign === s)
						.map((x) => (
							<p className="star-row" key={x.name}>
								<b>{x.name}</b> {x.angle} {x.house ? "ภพ " + x.house : ""}{" "}
								{x.standard}
							</p>
						))}
					{!points.some((x) => x.sign === s) &&
						"ไม่มีดาวที่แสดงในราศีนี้ ลองเลือกราศีที่มีตัวเลขกำกับ"}
				</div>
			</div>
		</div>
	);
}
function Graph({ g, topic }: { g: NonNullable<Chart["gr"]>; topic: Topic }) {
	const [col, pickCol] = useState(0);
	const [selected, set] = useState(g.age % 12),
		[nine, toggle] = useState(false);
	const age = g.age - (g.age % 12) + selected + 1;
	const note = graphReading(g.values, selected, topic, age);
	return (
		<>
			<p>วันเกิดตามปฏิทินไทย {g.lunar}</p>
			<figure className="graphbox">
				<div className="life-now" aria-live="polite">
					<div>
						<small>{selected === g.age % 12 ? "ปีปัจจุบัน" : "ปีที่เลือก"}</small>
						<h3>อายุย่าง {age} ปี</h3>
					</div>
					<strong>
						{g.values[selected]}
						<small> จาก 12</small>
					</strong>
				</div>
				<figcaption>
					<b>ค่าตามตำรา</b>
					<span>อายุย่างเป็นปี</span>
				</figcaption>
				<svg
					className="graph"
					onPointerUp={(e) => {
						const bounds = e.currentTarget.getBoundingClientRect();
						const i = Math.round(
							(((e.clientX - bounds.left) * 410) / bounds.width - 38) / 32,
						);
						if (i >= 0 && i < 12) set(i);
					}}
					viewBox="0 0 410 195"
					role="img"
					aria-label={"ค่าแต่ละปีในรอบนี้ " + g.values.join(", ")}
				>
					<rect
						className="band"
						x={24 + selected * 32}
						y="4"
						width="28"
						height="187"
						rx="4"
					/>
					{[0, 3, 6, 9, 12].map((v) => (
						<g key={v}>
							<path className="axis" d={"M22 " + (160 - v * 11) + "H405"} />
							<text x="10" y={164 - v * 11}>
								{v}
							</text>
						</g>
					))}
					<defs>
						<linearGradient id="lifeWash" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor="var(--focus)" stopOpacity=".27" />
							<stop offset="100%" stopColor="var(--focus)" stopOpacity="0" />
						</linearGradient>
					</defs>
					<polygon
						className="area"
						fill="url(#lifeWash)"
						points={
							"38,160 " +
							g.values
								.map((v, i) => 38 + i * 32 + "," + (160 - v * 11))
								.join(" ") +
							" 390,160"
						}
					/>
					<polyline
						className="series"
						pathLength="1"
						points={g.values
							.map((v, i) => 38 + i * 32 + "," + (160 - v * 11))
							.join(" ")}
					/>
					{g.values.map((v, i) => (
						<g key={String(i)}>
							<circle
								className={selected === i ? "chosen" : "point"}
								cx={38 + 32 * i}
								cy={160 - 11 * v}
								r={selected === i ? 5 : 3}
							/>
							<text x={38 + 32 * i} y={149 - 11 * v}>
								{v}
							</text>
							<text x={38 + 32 * i} y="181">
								{age - selected + i}
							</text>
						</g>
					))}
				</svg>
				<div className="year-controls">
					<button
						type="button"
						aria-label="ปีก่อนหน้า"
						disabled={selected === 0}
						onClick={() => set(selected - 1)}
					>
						‹
					</button>
					<label>
						อายุย่าง
						<select value={selected} onChange={(e) => set(+e.target.value)}>
							{g.values.map((x, i) => (
								<option key={String(i)} value={i}>
									{g.age - (g.age % 12) + i + 1} ปี ค่า {x}
								</option>
							))}
						</select>
					</label>
					<button
						type="button"
						aria-label="ปีถัดไป"
						disabled={selected === 11}
						onClick={() => set(selected + 1)}
					>
						›
					</button>
					<button type="button" onClick={() => set(g.age % 12)}>
						ปีนี้
					</button>
				</div>
				<div className="life-reading" aria-live="polite">
					<b>{note.fact}</b>
					<p>
						<small>ตัวอย่างชวนคิด</small>
						<br />
						{note.text}
					</p>
				</div>
				<small>ค่านี้เป็นสัญลักษณ์ตามตำรา ใช้ทำนายอายุขัยไม่ได้</small>
			</figure>
			<details>
				<summary>รหัสอ้างอิงคำชวนคิด</summary>
				<small>
					DD-ORIGINAL / {note.id} / {contentEdition}
				</small>
			</details>
			<h3>เลข 7 ตัว</h3>
			<p>
				แต่ละแถวเรียกว่า “ฐาน” สามแถวแรกแทนวัน เดือน และปีเกิด แถวที่สี่เป็นผลบวกของแต่ละช่อง
			</p>
			<button type="button" aria-pressed={nine} onClick={() => toggle(!nine)}>
				{nine ? "แสดง 4 ฐาน" : "แสดงครบ 9 ฐาน"}
			</button>
			<table>
				<tbody>
					{g.rows.slice(0, nine ? 9 : 4).map((r, i) => (
						<tr key={String(i)}>
							<th>ฐาน {i + 1}</th>
							{r.map((v, j) => (
								<td key={String(j)}>{v}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			<details>
				<summary>ตัวเลขในแต่ละฐานมาจากไหน</summary>
				<label>
					เลือกช่องที่จะดูวิธีคิด
					<select value={col} onChange={(e) => pickCol(Number(e.target.value))}>
						{g.rows[0].map((_, i) => (
							<option key={String(i)} value={i}>
								ช่องที่ {i + 1}
							</option>
						))}
					</select>
				</label>
				<div aria-live="polite">
					{explainColumn(g.rows, col)
						.slice(0, nine ? 6 : 1)
						.map((x) => (
							<p key={x}>{x}</p>
						))}
				</div>
				{!nine && <p>เลือกแสดงครบ 9 ฐานเพื่อดูวิธีคิดต่อ</p>}
			</details>
			<details>
				<summary>มหาทักษา 108 ปี</summary>
				<p>
					มหาทักษาเริ่มวันใหม่เวลา 06:00 น. คนเกิดตั้งแต่วันพุธ 18:00 น. ถึงก่อนวันพฤหัสบดี
					06:00 น. เริ่มรอบด้วยดาวราหู
				</p>
				{g.cycle.length
					? g.cycle.map((x) => (
							<p key={x.from}>
								{x.from} ถึงก่อน {x.to} ปี ดาว{x.star}{" "}
								{x.current && <b>ช่วงนี้ ดาว{x.minor}แทรก</b>}
							</p>
						))
					: "ยังระบุดาวเริ่มต้นไม่ได้ เพราะไม่ทราบเวลาเกิดที่แน่ชัด"}
			</details>
		</>
	);
}
const major =
	"ผู้เริ่มเดินทาง|นักมายากล|มหาสังฆราชินี|จักรพรรดินี|จักรพรรดิ|มหาสังฆราช|คู่รัก|รถศึก|พละกำลัง|ฤๅษี|กงล้อแห่งโชคชะตา|ความยุติธรรม|คนห้อยหัว|การสิ้นสุด|ความพอดี|ปีศาจ|หอคอย|ดวงดาว|ดวงจันทร์|ดวงอาทิตย์|การตื่นรู้|โลก".split(
		"|",
	);
const petit =
	"ผู้ขี่ม้า|โคลเวอร์|เรือ|บ้าน|ต้นไม้|เมฆ|งู|โลงศพ|ช่อดอกไม้|เคียว|แส้|นก|เด็ก|สุนัขจิ้งจอก|หมี|ดวงดาว|นกกระสา|สุนัข|หอคอย|สวน|ภูเขา|ทางแยก|หนู|หัวใจ|แหวน|หนังสือ|จดหมาย|ชาย|หญิง|ลิลลี|ดวงอาทิตย์|ดวงจันทร์|กุญแจ|ปลา|สมอ|ไม้กางเขน".split(
		"|",
	);
function cardTitle(deck: string, card: { id: string; name: string }) {
	const [s, n] = card.id.split("-");
	if (deck === "lenormand") return petit[Number(n) - 1];
	if (deck !== "tarot") return card.name;
	if (s === "major") return major[Number(n)];
	const suit: Record<string, string> = {
		cups: "ถ้วย",
		swords: "ดาบ",
		pentacles: "เหรียญ",
		wands: "ไม้เท้า",
	};
	return (
		([
			"หนึ่ง",
			"สอง",
			"สาม",
			"สี่",
			"ห้า",
			"หก",
			"เจ็ด",
			"แปด",
			"เก้า",
			"สิบ",
			"มหาดเล็ก",
			"อัศวิน",
			"ราชินี",
			"ราชา",
		][Number(n) - 1] ?? "") + suit[s]
	);
}
// An immutable, local-only result. No profile fields or client math are trusted for authorization.
export function resultEnvelope(
	c: Chart,
	r: Receipt,
	q: RequestData,
	entry?: ReturnType<typeof selected>,
) {
	const groups: [string, Source[], unknown][] = [];
	if (c.th) groups.push(["thai", ["thai"], c.th]);
	if (c.moon) groups.push(["astronomy", ["phase"], c.moon]);
	if (c.folios?.length)
		groups.push(["history", ["book"], { passages: c.folios }]);
	if (q.facts && c.exact) {
		const comparisons = synthesize(retrieve(q.topic, -1, q.facts).notes, true);
		if (comparisons.length) groups.push(["synthesis", [], { comparisons }]);
	}
	if (c.gr) groups.push(["life", lifeSources(c.gr), c.gr]);
	if (c.cn) groups.push(["bazi", ["bazi"], c.cn]);
	if (c.we) groups.push(["western", ["western"], c.we]);
	if (q.picks)
		four.forEach((deck, i) => {
			groups.push([
				deck,
				deck === "tarot" || deck === "lenormand" ? [deck] : [],
				[r.cards[i]],
			]);
		});
	else if (q.deck)
		groups.push([
			q.deck,
			q.deck === "tarot" || q.deck === "lenormand" ? [q.deck] : [],
			r.cards,
		]);
	groups.push([
		"symbols",
		["weekday"],
		{
			weekday: c.weekday,
			swatches: r.swatches,
			digit: (c.digit + r.offset) % 10,
		},
	]);
	const snapshot = groups.map(([system_id, keys, values]) => ({
		system_id,
		content_version: sourceEdition(system_id, r.version),
		configuration_revision: r.version,
		as_of: q.day,
		assumptions:
			c.weekday === null
				? {}
				: {
						zone: c.zone,
						exact: c.exact,
						location_supplied: !!c.place,
						day_boundary: system_id === "life" && c.dawn ? "06:00" : "00:00",
						taksa_boundary: system_id === "thai" ? "06:00" : undefined,
						maha_taksa_boundary:
							system_id === "life" && c.exact ? "06:00" : undefined,
						maha_taksa_wednesday_night:
							system_id === "life" && c.exact ? "18:00" : undefined,
					},
		warnings:
			["thai", "western", "bazi"].includes(system_id) && !c.exact
				? ["time_unknown_or_approximate", "sampled_not_continuous"]
				: [],
		unavailable:
			system_id === "life" && !c.exact
				? ["maha_taksa_cycle"]
				: ["thai", "western"].includes(system_id) && (!c.exact || !c.place)
					? ["ascendant", "houses"]
					: [],
		facts: Object.entries(values as Record<string, unknown>).map(
			([key, value]) => ({ fact_id: system_id + "." + key, value }),
		),
		evidence: [
			...[...keys, "original" as const].map((key) =>
				evidence(key, r.version, system_id),
			),
			...(system_id === "custom"
				? [
						{
							source_id: "DD-ADMIN",
							system_id,
							school_id: "creative",
							creator: r.credit,
							rule_id: "deck.original-approved",
							content_version: sourceEdition(system_id, r.version),
							configuration_revision: r.version,
							card_ids: r.cards.map((card) => card.id),
						},
					]
				: []),
		],
	}));
	// Keep a serialized snapshot to ensure later UI selections cannot mutate the record.
	return JSON.stringify(
		entry
			? [
					...snapshot,
					{
						system_id: entry.system_id,
						content_version: entry.content_version,
						as_of: q.day,
						evidence: [entry],
					},
				]
			: snapshot,
		null,
		2,
	);
}
export function Reading({
	chart: c,
	data: r,
	concern = -1,
	selection,
	onSelectReading,
	next,
	q,
	swatches,
}: {
	chart: Chart;
	concern?: number;
	selection?: Choice;
	onSelectReading?: (choice: Choice) => void;
	next?: () => void;
	data: Receipt;
	q: RequestData;
	swatches: string[];
}) {
	const [feedback, set] = useState(""),
		v = r.version,
		a = q.facts.thai,
		b = q.facts.western;
	const title = q.mode === "overview" ? "ภาพรวมของคุณ" : topics[q.topic];
	const reading = retrieve(q.topic, concern, q.facts);
	const subject = cases[q.topic][concern]?.[0];
	const [shown, showFace] = useState(0);
	const deckAt = (index: number) => (q.picks ? four[index] : q.deck);
	const meaning = (card: Receipt["cards"][number]) =>
		card.reversed && card.reverse ? card.reverse : card.meaning;
	if (subject) {
		reading.label = subject;
		reading.id = q.topic + "." + concern;
	}

	const extra = thaiNotes(c.th ?? undefined, c.gr ?? undefined, q.topic);
	const anchors = thaiFocus(c.th, c.gr, q.topic);
	const wd = new Date(q.day).getUTCDay();
	const first = r.cards[0];
	const theme = perspective(q, first?.id);
	const [localChoice, setLocal] = useState<Choice>({
		topic: q.topic,
		subject: concern,
		stage: -1,
		lens: -1,
	});
	const choice = selection ?? localChoice;
	const entry = selected(choice, theme);
	const main = reading.notes[0];
	const comparisons = synthesize(reading.notes, c.exact === true);
	const caption: Record<string, string> = {
		thai: "ผังไทย",
		life: "กราฟชีวิต",
		western: "ผังตะวันตก",
		bazi: "ปาจื้อ",
	};
	const [saving, save] = useState(false),
		[pdfError, failPdf] = useState("");
	const dated = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
		day: "numeric",
		month: "long",
		year: "numeric",
		era: "short",
		timeZone: "Asia/Bangkok",
	}).format(new Date(q.day));
	const cardMeaning = first
		? first.reversed && first.reverse
			? first.reverse
			: first.meaning
		: "";
	const summary =
		concern >= 0
			? advice[q.topic][concern]
			: (comparisons[0]?.text ?? main?.text ?? cardMeaning);
	const lead =
		q.mode === "overview" ? "ข้อคิดจากผังโดยรวม" : "คำอ่านเรื่อง" + topics[q.topic];
	const focus = q.mode === "overview" ? entry : null;
	// Freeze only the visible editorial content, never a profile or a replayable request.
	const ref = (
		system_id: string,
		rule_id: string,
		id: string,
		source_id = "DD-ORIGINAL",
		school_id = "creative",
		content_version: string = contentEdition,
	) => ({ system_id, rule_id, id, source_id, school_id, content_version });
	const combined = comparisons.map((x) => ({
		title:
			x.notes.map((n) => caption[n.system]).join(" กับ ") +
			(x.kind === "balance" ? " เน้นคนละด้าน" : " มีข้อคิดร่วมกัน"),
		body: x.text,
		sharedSun: x.notes.every(
			(n) => n.system === "thai" || n.system === "western",
		)
			? "ทั้งสองผังอ่านดวงอาทิตย์จากวันและเวลาเกิดชุดเดียวกัน จึงเป็นสองมุมมองจากข้อมูลเดียวกัน"
			: "",
		notes: x.notes,
		references: [
			ref("synthesis", "reflection.pair.v1", x.id),
			...x.notes.map((n) =>
				ref(
					n.system,
					evidence("original", v, n.system).rule_id.split(",")[0],
					n.id,
				),
			),
		],
	}));
	const book = c.folios.map((x) => ({
		title: x.name + "ในราศี" + signs[x.sign],
		body:
			"จักรทีปนี หน้า " +
			x.page +
			" " +
			x.gloss +
			" คำแนะนำจาก DooDuang " +
			x.reflection,
		references: [
			ref(
				"history",
				"chak.planet-sign.v2",
				x.id,
				"TH-JAK-2469",
				"chakrathipani",
			),
			ref("history", "chak.modern-application.v2", x.id),
		],
	}));
	const page: Page = {
		title:
			title +
			(focus
				? " เรื่อง" + focus.subject
				: concern >= 0
					? " เรื่อง" + reading.label
					: ""),
		date: dated,
		edition: "เนื้อหา " + contentEdition + " การตั้งค่าฉบับ " + v,
		passages: [
			...combined,
			...book,
			...(concern >= 0
				? [
						{
							title: lead,
							body: summary,
							references: [
								ref("reflection", "reflection.situation.v1", reading.id),
							],
						},
					]
				: []),
			...reading.notes.map((n) => ({
				title: caption[n.system],
				body: n.text,
				references: [
					ref(
						n.system,
						evidence("original", v, n.system).rule_id.split(",")[0],
						n.id,
					),
				],
			})),
			...r.cards.map((x, i) => ({
				title:
					"ใบที่ " +
					(i + 1) +
					" " +
					cardTitle(deckAt(i), x) +
					(x.reversed ? " กลับหัว" : ""),
				body: x.reversed && x.reverse ? x.reverse : x.meaning,
				references: [
					ref(
						deckAt(i),
						evidence("original", v, deckAt(i)).rule_id,
						x.id +
							(x.reversed ? ".reverse" : ".upright") +
							(q.deck === "custom" ? " " + r.credit : ""),
						q.deck === "custom" ? "DD-ADMIN" : "DD-ORIGINAL",
						"creative",
						sourceEdition(deckAt(i), v),
					),
				],
			})),
			...(entry
				? [
						{
							title: entry.subject + " " + entry.stage,
							body: entry.advice + " " + entry.guidance,
							references: [citation(entry)],
						},
					]
				: []),
			...r.rules.map((rule) => ({
				title: rule.title,
				body: rule.text,
				references: [
					ref(
						rule.system,
						rule.id,
						rule.section,
						rule.source,
						"creative",
						"admin-" + v,
					),
				],
			})),
			{
				title: "สีและเลขประจำวัน",
				body:
					"สี" +
					colors[wd][0] +
					" เลข " +
					((c.digit + r.offset) % 10) +
					" ใช้เป็นสัญลักษณ์เพื่อความบันเทิง",
				references: [
					ref(
						"symbols",
						"weekday.seven-colours",
						"weekday." + wd,
						"TH-WEEK",
						"weekday",
					),
					ref("symbols", "digit.date-fold31", "offset." + r.offset),
				],
			},
		],
	};
	const compare =
		a !== undefined && b !== undefined
			? a === b
				? "ผังไทยและผังตะวันตกวางอาทิตย์ไว้ที่ราศี" + signs[a] + " ตรงกัน"
				: "ผังไทยวางอาทิตย์ไว้ที่ราศี" +
					signs[a] +
					" ส่วนผังตะวันตกอยู่ที่ราศี" +
					signs[b] +
					" เพราะใช้จุดอ้างอิงต่างกัน"
			: "ข้อมูลที่มีไม่พอเทียบราศีอาทิตย์ทั้งสองวิธี";
	const zoneName = c.zone === "Asia/Bangkok" ? "ประเทศไทย" : c.zone;
	const limits = !c.exact
		? "เวลาเกิดไม่แน่ชัด จึงแสดงเฉพาะราศีที่ตรงกันจากการลองคำนวณหลายเวลา ผลอาจเปลี่ยนได้ระหว่างวัน"
		: !c.place
			? "หากไม่มีสถานที่เกิด จะระบุไม่ได้ว่าราศีใดอยู่ตรงขอบฟ้าในเวลาเกิด"
			: "คำนวณจากเวลาที่ระบุและพิกัดอ้างอิงของพื้นที่เกิด";
	async function exportPdf() {
		if (saving) return;
		save(true);
		failPdf("");
		try {
			const { downloadReport } = await import("./reportPdf");
			const sourceKeys: Source[] = ["original", "weekday"];
			if (book.length) sourceKeys.push("book");
			if (c.th) sourceKeys.push("thai");
			if (c.gr) sourceKeys.push("life", "graph");
			if (c.cn) sourceKeys.push("bazi");
			if (c.we) sourceKeys.push("western");
			if (q.deck === "tarot" || q.deck === "lenormand") sourceKeys.push(q.deck);
			const personal = entry
				? [
						{
							heading: entry.subject,
							newPage: true,
							pageTitle: "เรื่องใกล้ตัว",
							body: [
								entry.advice,
								entry.guidance,
								"เรื่องที่เลือก   " + entry.stage,
								"มุมอ่าน   " + entry.lens,
							],
						},
						{ heading: "ตัวอย่างประกอบ", body: [entry.insight, entry.action] },
						{ heading: "คำถามสำหรับตัวอย่างนี้", body: [entry.check] },
					]
				: [];
			const chartNotes = reading.notes.map((n) => [
				caption[n.system],
				n.system === "thai" && a !== undefined
					? "อาทิตย์ราศี" + signs[a]
					: n.system === "western" && b !== undefined
						? "อาทิตย์ราศี" + signs[b]
						: n.system === "life"
							? "ค่ากราฟ " + q.facts.life
							: n.system === "bazi" && q.facts.bazi !== undefined
								? "ธาตุ" +
									["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"][Math.floor(q.facts.bazi / 2)]
								: "ข้อมูลไม่พอ",
				n.text.replace(/^ลอง/, ""),
			]);
			await downloadReport(
				q.day,
				dated,
				[
					{
						heading: focus?.subject ?? subject ?? lead,
						body: [focus?.advice ?? summary, compare, limits],
					},
					{
						heading: "แต่ละวิธีชวนให้มองเรื่องใด",
						body: [],
						table: {
							headers: ["ศาสตร์", "ผลคำนวณ", "ประเด็นที่อ่านได้"],
							rows: chartNotes,
						},
					},
					{
						heading: "ข้อมูลที่ใช้คำนวณ",
						body: [
							"ใช้เวลาของ" +
								zoneName +
								"   " +
								(c.exact ? "ระบุเวลาเกิด" : "เวลาเกิดไม่แน่ชัด") +
								"   " +
								(c.place ? "อ้างอิงพื้นที่ " + c.place : "ไม่ได้ระบุพื้นที่"),
							...(c.gr ? ["วันเกิดตามปฏิทินไทย " + c.gr.lunar] : []),
						],
					},
					{
						heading: "สีและเลขประจำวัน",
						body: [
							"สี" +
								colors[wd][0] +
								"   เลข " +
								((c.digit + r.offset) % 10) +
								"   ใช้เป็นสัญลักษณ์เพื่อความบันเทิง",
						],
					},
					{
						heading: c.gr ? "กราฟชีวิตรอบสิบสองปี" : "ขอบเขตของผัง",
						pageTitle: "กราฟชีวิตและจังหวะรายปี",
						graph: c.gr?.values,
						age: c.gr?.age,
						newPage: true,
						body: [
							c.gr
								? "อายุย่าง " +
									(c.gr.age + 1) +
									" ปี ค่าในตำรา " +
									c.gr.values[c.gr.age % 12] +
									" จาก 12 ตัวเลขแสดงลำดับในรอบปี ไม่ใช่คะแนนความสำเร็จ"
								: "ข้อมูลวันหรือเขตเวลาไม่พอสำหรับกราฟชีวิต",
							...(c.gr
								? [
										graphReading(
											c.gr.values,
											c.gr.age % 12,
											q.topic,
											c.gr.age + 1,
										).fact,
										"ตัวอย่างชวนคิด   " +
											graphReading(
												c.gr.values,
												c.gr.age % 12,
												q.topic,
												c.gr.age + 1,
											).text,
									]
								: []),
							...anchors
								.slice(0, 1)
								.map((n) => "ตัวอย่างจากตำแหน่งในผัง   " + n.text),
						],
					},

					...(c.gr
						? [
								{
									heading: "เลข 7 ตัว 9 ฐาน",
									newPage: true,
									pageTitle: "รายละเอียดผังไทย",
									body: [
										"อ่านตารางจากบนลงล่าง สามแถวแรกมาจากวัน เดือน และปีเกิด แถวที่สี่รวมตัวเลขในช่องเดียวกัน อีกห้าแถวใช้ผลรวมมาคิดต่อ",
									],
									table: {
										headers: ["ฐาน", "1", "2", "3", "4", "5", "6", "7"],
										rows: c.gr.rows.map((row, i) => [
											String(i + 1),
											...row.map(String),
										]),
									},
								},
								{
									heading: "จุดที่ใช้ประกอบการอ่าน",
									body: extra.slice(0, 3).map((n) => "ตัวอย่าง   " + n.text),
								},
							]
						: []),
					...personal,
					...r.rules.map((rule, i) => ({
						heading: "คำอ่านเสริม " + (i + 1),
						pageTitle: "บทอ่านจากผู้ดูแล",
						newPage: i === 0,
						body: [rule.title, rule.text],
					})),
					...(combined.length || book.length
						? [
								...combined.map((x, i) => ({
									newPage: i === 0,
									pageTitle: "เทียบข้อคิดจากแต่ละวิธี",
									heading: x.title,
									body: [
										x.body,
										...x.notes.map((n) => caption[n.system] + "   " + n.text),
										...(x.sharedSun ? [x.sharedSun] : []),
									],
								})),
								...(book.length
									? [
											{
												heading: "วิธีอ่านตำรา",
												pageTitle: "คำอ่านจากจักรทีปนี",
												newPage: true,
												body: [
													"ข้อความจากฉบับ พ.ศ. 2469 สรุปความเชื่อในยุคนั้น เราใช้ผังปัจจุบันค้นตำแหน่งที่ตรงกัน ยังยืนยันไม่ได้ว่าผู้แต่งใช้วิธีคำนวณเดียวกัน คำแนะนำเป็นงานเขียนของ DooDuang",
												],
											},
										]
									: []),
								...c.folios.map((x, i) => ({
									heading: book[i].title,
									body: [x.gloss, "คำแนะนำจาก DooDuang   " + x.reflection],
									scan: x.scan,
									paragraph: x.paragraph,
								})),
							]
						: []),
					{
						heading: "คำอ่านนี้มาจากไหน",
						pageTitle: "ที่มาและวิธีอ่าน",
						newPage: true,
						body: [
							"วันเกิดใช้คำนวณตำแหน่งดาวและตัวเลข ส่วนคำชวนคิดเป็นงานเขียนของดูดวง ใช้ประกอบการทบทวนเรื่องที่กำลังสนใจ",
							"ราศีในแต่ละตำราอาจต่างกัน เพราะแต่ละวิธีกำหนดจุดเริ่มนับราศีต่างกัน",
							...sourceKeys.map((s) => {
								const e = evidence(s, v);
								return e.title + " โดย " + e.creator;
							}),
							...(c.moon
								? ["ปฏิทินดวงจันทร์ตามเวลาประเทศไทย ตรวจเทียบกับตารางของนาซา"]
								: []),
							...(entry
								? ["ดูรหัสอ้างอิงของบทตามสถานการณ์ได้ในช่องคำสำคัญของคุณสมบัติไฟล์ PDF"]
								: []),
							"หากต้องการตรวจวิธีคำนวณ ให้เปิดรายงานในเว็บแล้วเลือกที่มาและวิธีอ่านใต้หัวข้อที่สนใจ",
							"ฉบับเนื้อหา " +
								contentEdition.slice(1) +
								"   ฉบับการตั้งค่า " +
								r.version,
						],
					},
				],
				focus?.subject ?? "ภาพรวม",
				entry ? citation(entry) : undefined,
				[
					...page.passages.flatMap((p) => p.references),
					...(c.gr
						? [
								ref(
									"life",
									"graph.compare",
									graphReading(
										c.gr.values,
										c.gr.age % 12,
										q.topic,
										c.gr.age + 1,
									).id,
								),
							]
						: []),
				],
			);
		} catch {
			failPdf("สร้างไฟล์ไม่สำเร็จ ลองเปิดผ่านเบราว์เซอร์รุ่นล่าสุดแล้วกดอีกครั้ง");
		} finally {
			save(false);
		}
	}
	return (
		<article className={"appear report" + (q.picks ? " deck-reading" : "")}>
			<div className="reporttop">
				<div>
					<p>
						{dated}
						{r.ai && " ใช้ AI ช่วยเลือกมุมอ่าน"}
					</p>
					<h1>{q.picks ? (subject ?? "คำอ่านจากไพ่ทั้งสี่ใบ") : title}</h1>
				</div>
				<Dao mini />
			</div>
			{q.mode === "overview" && (
				<>
					<div className="overview-lead">
						<h2>{focus?.subject ?? subject ?? lead}</h2>
						<p>{focus?.advice ?? summary}</p>
						{combined.map((x, i) => (
							<details key={x.references[0].id} className="pair-reading">
								<summary>{x.title}</summary>
								{(i > 0 || focus || concern >= 0) && <p>{x.body}</p>}
								{x.notes.map((n) => (
									<p key={n.id}>
										<b>{caption[n.system]}</b> {n.text}
									</p>
								))}
								<p>
									{x.sharedSun ||
										"ข้อสรุปนี้มาจากการเทียบคำแนะนำของ DooDuang ทั้งสองข้อ"}
								</p>
								<details>
									<summary>ที่มาของข้อสรุป</summary>
									{x.references.map((r) => (
										<p key={r.id}>
											<small>{Object.values(r).join(" / ")}</small>
										</p>
									))}
								</details>
							</details>
						))}
						{!combined.length && reading.notes.length > 1 && (
							<small>
								{c.exact
									? "ยังไม่มีบทที่เทียบผลคู่นี้ จึงแยกคำแนะนำไว้ตามวิธีอ่าน"
									: "เมื่อเวลาเกิดไม่แน่ชัด จะแยกอ่านแต่ละวิธี"}
							</small>
						)}
						<p>{compare}</p>
						<small>{limits}</small>
						<div className="actions">
							<button
								className="primary"
								type="button"
								onClick={exportPdf}
								disabled={saving}
							>
								{saving ? "กำลังจัดหน้า" : "ดาวน์โหลด PDF"}
							</button>
							<small>สร้างในเครื่อง ไม่ใช้สิทธิ์เพิ่ม</small>
						</div>
						{pdfError && <p role="alert">{pdfError}</p>}
					</div>
					<nav className="jump" aria-label="สารบัญรายงาน">
						{c.th && <a href="#thai">ผังไทย</a>}
						{c.gr && <a href="#life">กราฟชีวิต</a>}
						{c.cn && <a href="#china">ปาจื้อ</a>}
						{c.we && <a href="#west">ตะวันตก</a>}
						{q.deck && <a href="#deck">ไพ่</a>}
						<a href="#explore">เรื่องใกล้ตัว</a>
					</nav>
				</>
			)}
			{q.deck && r.cards.length > 0 && (
				<section className="cards-report" id="deck">
					{!q.picks && (
						<h2>{q.deck === "custom" ? r.credit : deckNames[q.deck]}</h2>
					)}
					{q.picks && (
						<div className="spread-result">
							{subject && (
								<>
									<small>คำแนะนำตามหัวข้อที่ถาม</small>
									<p className="verdict">{summary}</p>
									<details>
										<summary>ที่มาของคำแนะนำ</summary>
										<small>
											{Object.values(
												ref(
													"reflection",
													"reflection.situation.v1",
													reading.id,
												),
											).join(" / ")}
										</small>
									</details>
								</>
							)}
							<div className="reading-room">
								<div className="hand">
									<h2>ไพ่ทั้งสี่ใบ</h2>
									<p>แตะไพ่เพื่ออ่านทีละใบ</p>
									<div className="spread-faces">
										{r.cards.map((card, i) => (
											<a
												key={card.id}
												href={"#face" + i}
												aria-controls={"face" + i}
												aria-current={shown === i ? "true" : undefined}
												onClick={(e) => {
													e.preventDefault();
													showFace(i);
													requestAnimationFrame(() => {
														const panel = document.getElementById("face" + i);
														if (
															panel &&
															panel.getBoundingClientRect().bottom > innerHeight
														)
															panel.scrollIntoView({
																block: "nearest",
																behavior: "instant",
															});
													});
												}}
												style={{ animationDelay: i * 90 + "ms" }}
											>
												<small>{deckNames[four[i]]}</small>
												<Emblem id={card.id} reversed={!!card.reversed} />
												<b>{cardTitle(four[i], card)}</b>
												{card.reversed && <small>กลับหัว</small>}
											</a>
										))}
									</div>
								</div>
								<div className="card-copy" aria-live="polite">
									{r.cards.map((card, i) => (
										<div
											hidden={i !== shown}
											className="perspective"
											key={card.id}
											id={"face" + i}
										>
											<h3>
												{
													[
														"ประเด็นหลัก",
														"สิ่งที่ควรสังเกต",
														"แนวทางรับมือ",
														"ท่าทีที่เหมาะสม",
													][i]
												}{" "}
												<small>
													{cardTitle(four[i], card)}
													{card.reversed ? " กลับหัว" : ""}
												</small>
											</h3>
											<p>{meaning(card)}</p>
											<div className="turn-card">
												<span>ใบที่ {i + 1} จาก 4</span>
												<button
													type="button"
													onClick={() => {
														const next = (i + 1) % 4;
														showFace(next);
														requestAnimationFrame(() =>
															document
																.querySelector<HTMLButtonElement>(
																	"#face" + next + " .turn-card button",
																)
																?.focus({ preventScroll: true }),
														);
													}}
												>
													{i === 3 ? "กลับไปใบแรก" : "อ่านใบถัดไป"}
												</button>
											</div>
											<Evidence
												ids={
													i === 0
														? ["tarot", "original"]
														: i === 1
															? ["lenormand", "original"]
															: ["original"]
												}
												v={v}
												system={four[i]}
											/>{" "}
										</div>
									))}
								</div>
							</div>
						</div>
					)}
					{q.deck === "custom" && (
						<small>สำรับผู้ดูแล DD-ADMIN / {sourceEdition(q.deck, v)}</small>
					)}
					{!q.picks && (
						<>
							{r.cards.length > 1 && <p>เลือกไพ่แต่ละใบเพื่ออ่านได้เลย</p>}
							{["chinese_cards", "oracle", "custom"].includes(q.deck) && (
								<p>สำรับสร้างสรรค์ ใช้สัญลักษณ์ชวนคิด</p>
							)}
							<Story
								key={r.id}
								topic={q.topic}
								scenes={r.cards.map((x, i) => ({
									title: cardTitle(deckAt(i), x),
									text: x.reversed && x.reverse ? x.reverse : x.meaning,

									back: x.reversed,
								}))}
							/>
							<Evidence
								ids={
									q.deck === "tarot" || q.deck === "lenormand"
										? [q.deck]
										: ["original"]
								}
								v={v}
								system={q.deck}
							/>
						</>
					)}
				</section>
			)}
			<details id="explore" className="deeper">
				<summary>สำรวจเรื่องใกล้ตัวเพิ่มเติม</summary>
				<DeepReading
					key={r.id}
					domain={q.topic}
					selection={choice}
					change={onSelectReading ?? setLocal}
					theme={theme}
					overview={q.mode === "overview"}
				/>
			</details>
			<section className="interpret">
				<h2>{["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][r.choice]}</h2>
				{!q.picks && q.mode !== "overview" && <p>{summary}</p>}
				{concern >= 0 && (
					<details>
						<summary>ที่มาของคำแนะนำตามเรื่อง</summary>
						<small>
							DD-ORIGINAL / {contentEdition} / reflection / creative /
							reflection.situation.v1 / {q.topic}.{concern}
						</small>
					</details>
				)}
				{concern >= 0 && main && (
					<p>
						ข้อคิดจาก{caption[main.system]} {main.text}
					</p>
				)}
				{concern < 0 && first && !main && (
					<small>
						จากไพ่ใบแรก {cardTitle(q.deck, first)}
						{first.reversed ? " กลับหัว" : ""}
					</small>
				)}
				{concern >= 0 &&
					reading.label === retrieve(q.topic, concern, q.facts).label && (
						<details open={r.choice === 2 || undefined}>
							<summary>คำถามประกอบเรื่องที่เลือก</summary>
							<p>{reading.question}</p>
						</details>
					)}
				<details>
					<summary>ทำไมจึงอ่านแบบนี้</summary>
					<p>
						คำอ่านเริ่มจากเรื่องที่เลือก แล้วนำผลของแต่ละวิธีมาชวนคิดต่อ
						ส่วนที่เป็นคำแนะนำเรียบเรียงโดยดูดวง
					</p>
					{reading.notes.map((n) => (
						<p key={n.id}>
							<b>{caption[n.system]}</b> {n.text}
						</p>
					))}
					{anchors.map((n) => (
						<p key={n.id}>{n.text}</p>
					))}
					{extra.map((n) => (
						<p key={n.id}>{n.text}</p>
					))}
					<details>
						<summary>ดูแหล่งข้อมูลและรหัสอ้างอิง</summary>
						{r.cards.length > 0 && (
							<p>ไพ่ที่เปิด {r.cards.map((x) => x.id).join(" ")}</p>
						)}
						{reading.notes.map((n) => (
							<p key={n.id}>DD-ORIGINAL / {n.id}</p>
						))}
						{anchors.map((n) => (
							<p key={n.id}>
								{n.fact}{" "}
								<a href={n.url} target="_blank" rel="noreferrer">
									{n.anchor} ที่มาของชื่อช่อง
								</a>{" "}
								{n.source} / {n.rule} / {n.id}
							</p>
						))}
						{extra.map((n) => (
							<p key={n.id}>
								{n.fact} {n.source} / {n.rule} / {n.id}
							</p>
						))}
						<small>
							DD-ORIGINAL / {reading.id} / {contentEdition}
							{first && " " + first.id}
						</small>
					</details>
				</details>
			</section>
			{next && (
				<button type="button" onClick={next}>
					เริ่มคำถามใหม่
				</button>
			)}
			{c.weekday !== null && q.mode !== "overview" && <p>{limits}</p>}
			{c.th && (
				<section id="thai">
					<h2>{systems.thai}</h2>
					<p>
						{a === undefined
							? "วันเปลี่ยนราศี จึงเว้นราศีอาทิตย์"
							: "อาทิตย์ในราศี" + signs[a] + " ลองถามตัวเองว่า" + prompts[a]}
					</p>
					<Wheel points={c.th.points} />
					<details>
						<summary>ภพ ทักษา และดาวจร</summary>
						<p>{c.th.lunar}</p>
						<p>{c.th.houses.join(" / ")}</p>
						<p>ทักษาตัดวันที่ 06:00 น. {c.th.taksa.join(" / ") || "ยังระบุไม่ได้"}</p>
						<p>ดาวจรต้นวันตามเวลาไทย</p>
						{c.th.transit.map((x) => (
							<div key={x.name}>
								{x.name} {signs[x.sign]} {x.angle}
							</div>
						))}
					</details>
					{c.moon && (
						<details>
							<summary>ดวงจันทร์ช่วงวันเกิด</summary>
							<p>
								ปฏิทินไทยระบุว่า{c.th.lunar}{" "}
								ส่วนด้านล่างแสดงวันที่ดวงจันทร์เปลี่ยนระยะตามเวลาประเทศไทย
								วันเพ็ญตามปฏิทินกับเวลาที่ดวงจันทร์เต็มดวงอาจต่างกันได้
							</p>
							{[c.moon.before, c.moon.today, c.moon.after].map(
								(x) =>
									x && (
										<p key={x.id}>
											{x.name} วันที่ {x.date}
											{x === c.moon?.today ? " ตรงกับวันเกิด" : ""}
											<br />
										</p>
									),
							)}
							<details>
								<summary>รหัสอ้างอิงปฏิทิน</summary>
								<p>
									{[c.moon.before, c.moon.today, c.moon.after]
										.map((x) => x?.id)
										.filter(Boolean)
										.join(" / ")}
								</p>
							</details>
							<Evidence ids={["phase"]} v={v} system="astronomy" />
						</details>
					)}
					{c.folios?.length > 0 && (
						<details>
							<summary>อ่านคู่กับตำราจักรทีปนี</summary>
							<p>
								หนังสือฉบับ พ.ศ. 2469 กล่าวถึงดาวในราศีเหล่านี้
								เราใช้ผังที่คำนวณในปัจจุบันค้นข้อความที่ตรงกัน
								ยังยืนยันไม่ได้ว่าผู้แต่งใช้วิธีคำนวณเดียวกัน ข้อความต่อไปนี้สรุปความเชื่อในยุคนั้น
								ส่วนคำแนะนำเป็นงานเขียนร่วมสมัยของ DooDuang
							</p>
							{c.folios.map((x) => (
								<div key={x.id}>
									<h3>
										{x.name}ในราศี{signs[x.sign]}
									</h3>
									<p>{x.gloss}</p>
									<p>
										<b>คำแนะนำจาก DooDuang</b> {x.reflection}
									</p>
									<details>
										<summary>ตำแหน่งข้อความในเล่ม</summary>
										<p>
											<a
												href={sources.book[4] + "#page=" + x.scan}
												target="_blank"
												rel="noopener noreferrer"
											>
												เปิดต้นฉบับหน้า {x.page} ในไฟล์ PDF
											</a>{" "}
											ย่อหน้าที่ {x.paragraph} นับเฉพาะราศี{signs[x.sign]}ในหน้านี้
										</p>
										<small>
											ตำรา {sources.book[0]} / history / chakrathipani /{" "}
											{evidence("book", v, "history").rule_id} / {x.id} /{" "}
											{contentEdition}
										</small>
										<small>
											คำแนะนำ DD-ORIGINAL / history / creative /{" "}
											{evidence("original", v, "history").rule_id} / {x.id} /{" "}
											{contentEdition}
										</small>
									</details>
								</div>
							))}
							<Evidence ids={["book"]} v={v} system="history" />
						</details>
					)}
					<Evidence ids={["thai"]} v={v} system="thai" />
				</section>
			)}
			{c.gr && (
				<section id="life">
					<h2>กราฟชีวิต</h2>
					<p>
						เปลี่ยนวันเวลา {c.dawn ? "06:00" : "00:00"} น. กราฟนี้นับอายุที่กำลังจะครบ เช่น
						คนอายุ 29 ปีจะอยู่ที่อายุย่าง 30 ปี ลองเลือกอายุที่ผ่านมา
						แล้วนึกถึงเรื่องที่คุณให้เวลามากที่สุดในปีนั้น
					</p>
					<Graph g={c.gr} topic={q.topic} />
					<Evidence ids={lifeSources(c.gr)} system="life" v={v} />
				</section>
			)}
			{c.cn && (
				<section id="china">
					<h2>ปาจื้อ</h2>
					<p>
						ตามปฏิทินจีน วันเกิดนี้ตรงกับธาตุ
						{["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"][Math.floor(q.facts.bazi! / 2)]}{" "}
						{
							[
								"ถ้าอยากเริ่มต้นใหม่ คุณอยากฝึกเรื่องไหนก่อน",
								"มีเรื่องอะไรที่อยากเล่าให้คนสำคัญฟัง",
								"ตอนนี้อะไรช่วยให้รู้สึกมั่นคง",
								"มีภาระไหนที่อยากวางลงเพื่อให้วันเบาขึ้น",
								"ลองนึกถึงทางอื่นที่ยังไม่ได้ลอง",
							][Math.floor(q.facts.bazi! / 2)]
						}
					</p>
					<details>
						<summary>ดูตารางวันเกิดตามปฏิทินจีน</summary>
						<p>
							แต่ละแถวแทนปี เดือน วัน หรือเวลาเกิด ใช้เวลาท้องถิ่นและแบ่งเดือนตามฤดูกาลของจีน
						</p>
						{c.cn.rows.map((row, i) => (
							<p key={String(i)}>
								<b>
									เสา{["ปี", "เดือน", "วัน", "เวลา"][i]}{" "}
									{row[0] || "อยู่ช่วงเปลี่ยนสารท"}
								</b>{" "}
								{row.length > 0 && (
									<>
										ธาตุ {row[1]} ธาตุแฝง {row[2]} สิบเทพ {row.slice(3).join(" ")}
									</>
								)}
							</p>
						))}
						<p>
							{c.cn.luck.length > 0 &&
								"เริ่มรอบสิบปี ค.ศ. " + c.cn.luck.join(" / ")}
						</p>
					</details>
					<Evidence ids={["bazi"]} system="bazi" v={v} />
				</section>
			)}
			{c.we && (
				<section id="west">
					<h2>ดวงตะวันตก</h2>
					<p>
						{b !== undefined ? "ดวงอาทิตย์อยู่ในราศี" + signs[b] + " ลองนึกดูว่า " : ""}
						{b !== undefined ? prompts[b] : "อาทิตย์คาบเกี่ยวราศี"}
					</p>
					<Wheel points={c.we.points} />
					<details>
						<summary>มุมสัมพันธ์และดาวจร</summary>
						<p>{c.we.aspects.join(" / ") || "ไม่มีมุมที่ระบุได้"}</p>
						<p>ต้นวันตามเวลาไทย {c.we.transit.join(" / ")}</p>
					</details>
					<Evidence ids={["western"]} system="western" v={v} />
				</section>
			)}
			{r.rules.map((x) => (
				<div key={x.id}>
					<p>
						<b>{x.title}</b> {x.text}
					</p>
					<details>
						<summary>ที่มาของบทอ่านเสริม</summary>
						{x.id} / {x.system} / creative / {x.source} / {x.section} /
						เนื้อหาผู้ดูแลฉบับ {v}
					</details>
				</div>
			))}
			<section>
				<h2>สีและเลขประจำวัน</h2>
				<Guide
					digit={(c.digit + r.offset) % 10}
					colorName={colors[wd][0]}
					dayColor={swatches[wd]}
				/>
				{[new Date(q.day).getUTCDay(), c.weekday].map((x, i) =>
					x === null ? null : (
						<p key={String(i)}>
							<span className="swatch" style={{ background: swatches[x] }} />
							{i ? "สีตามวันเกิด" : "สีวันนี้"} สี{colors[x][0]}
							{swatches[x] !== colors[x][1] && " สีตัวอย่างที่ผู้ดูแลเลือก"}
						</p>
					),
				)}
				<p>
					เลขเล่นสนุก {(c.digit + r.offset) % 10} คิดจากวันที่อ่าน
					{c.weekday !== null ? "และวันเกิด" : ""}{" "}
					{r.offset ? "ปรับค่า " + r.offset : ""} ไม่มีผลต่อโอกาสถูกรางวัล
				</p>
				<Evidence ids={["weekday"]} v={v} system="symbols" />
			</section>
			<KeepPage key={JSON.stringify(choice)} page={page} />
			<details>
				<summary>รายละเอียดผลคำนวณและรหัสอ้างอิง</summary>
				<p>ข้อมูลในส่วนนี้อาจบอกวันเกิดได้ ควรเก็บไว้ดูเอง</p>
				<pre>{resultEnvelope(c, r, q, entry)}</pre>
			</details>
			<p>{disclaimer}</p>
			{feedback || (
				<div className="actions">
					{["มีประโยชน์", "ไม่ตรงประเด็น"].map((x, i) => (
						<button
							type="button"
							key={x}
							onClick={() =>
								api("feedback", { id: q.id, value: i ? -1 : 1 })
									.then(() => set("ขอบคุณที่บอกเรา"))
									.catch(() => set("บันทึกไม่ได้"))
							}
						>
							{x}
						</button>
					))}
				</div>
			)}
		</article>
	);
}
