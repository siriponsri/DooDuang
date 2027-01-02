import { exportReport } from "./exportReport";
import { ThaiSection, LifeSection, BaziSection, WesternSection, SymbolsSection, lifeSources } from "./Traditions";
import { OverviewLead } from "./OverviewLead";
import { Evidence } from "./Evidence";
export { Evidence } from "./Evidence";
import { cardTitle } from "./cardNames";
import { CardResult } from "./CardResult";
import { cases } from "./interpretations";
import { spreadDecks as four } from "./deckSizes";
import {
	lunarWindow,
	folioMatches,
} from "./almanacKnowledge";
import { DeepReading, selected, type Choice } from "./DeepReading";
import { perspective, citation } from "./interpretations";
import { Dao } from "./Dao";
import { KeepPage } from "./Notebook";
import type { Page } from "./savedText";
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
	sourceEdition,
	evidence,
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
export type Chart = ReturnType<typeof compute>;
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
	const deckAt = (index: number) => (q.picks ? four[index] : q.deck);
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
	const exportPdf = () => exportReport({ saving, save, failPdf, c, q, r, book, entry, reading, caption, a, b, dated, focus, subject, lead, summary, compare, limits, zoneName, wd, anchors, extra, combined, page, ref, v });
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
				{!q.picks && <Dao mini />}
			</div>
			<OverviewLead q={q} c={c} focus={focus} subject={subject} lead={lead} summary={summary} concern={concern} combined={combined} caption={caption} reading={reading} compare={compare} limits={limits} exportPdf={exportPdf} saving={saving} pdfError={pdfError} />
			<CardResult q={q} r={r} subject={subject} summary={summary} />
			{q.picks && <section className="daily-row" aria-label="สีและเลขประจำวัน"><h2>สีและเลขประจำวัน</h2><p><span className="swatch" style={{ background: swatches[wd] }} /> สี{colors[wd][0]}</p><p>เลข {(c.digit + r.offset) % 10}</p></section>}
			{q.picks && <KeepPage key={JSON.stringify(choice)} page={page} />}
			{q.picks && (feedback || <div className="actions">{["มีประโยชน์", "ไม่ตรงประเด็น"].map((x, i) => <button type="button" key={x} onClick={() => api("feedback", { id: q.id, value: i ? -1 : 1 }).then(() => set("ขอบคุณที่บอกเรา")).catch(() => set("บันทึกไม่ได้"))}>{x}</button>)}</div>)}
			{q.picks && next && <button type="button" onClick={next}>ถามเรื่องต่อไป</button>}
			{q.picks ? <details className="card-sources"><summary>ที่มาและวิธีอ่าน</summary>			<details id="explore" className="deeper">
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
			<section className="interpret" aria-label={["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][r.choice]}>
				{((!q.picks && q.mode !== "overview") || (concern >= 0 && main) || (concern < 0 && first && !main)) && <h2>{["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][r.choice]}</h2>}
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

			{c.weekday !== null && q.mode !== "overview" && <p>{limits}</p>}
			<ThaiSection c={c} q={q} v={v} />
			<LifeSection c={c} q={q} v={v} />
			<BaziSection c={c} q={q} v={v} />
			<WesternSection c={c} q={q} v={v} />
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
			<p>เลขเล่นสนุก {(c.digit + r.offset) % 10} คิดจากวันที่อ่าน {r.offset ? "ปรับค่า " + r.offset : ""} ไม่มีผลต่อโอกาสถูกรางวัล</p><Evidence ids={["weekday"]} v={v} system="symbols" />{four.map((deck, i) => <Evidence key={deck} ids={i === 0 ? ["tarot", "original"] : i === 1 ? ["lenormand", "original"] : ["original"]} v={v} system={deck} />)}<p>ข้อมูลในส่วนนี้อาจบอกวันเกิดได้ ควรเก็บไว้ดูเอง</p><pre>{resultEnvelope(c, r, q, entry)}</pre></details> : <>{null}			<details id="explore" className="deeper">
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
			<section className="interpret" aria-label={["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][r.choice]}>
				{((!q.picks && q.mode !== "overview") || (concern >= 0 && main) || (concern < 0 && first && !main)) && <h2>{["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"][r.choice]}</h2>}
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
			<ThaiSection c={c} q={q} v={v} />
			<LifeSection c={c} q={q} v={v} />
			<BaziSection c={c} q={q} v={v} />
			<WesternSection c={c} q={q} v={v} />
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
			<SymbolsSection c={c} q={q} r={r} v={v} swatches={swatches} /></>}

			{!q.picks && <KeepPage key={JSON.stringify(choice)} page={page} />}
			{!q.picks && <details>
				<summary>รายละเอียดผลคำนวณและรหัสอ้างอิง</summary>
				<p>ข้อมูลในส่วนนี้อาจบอกวันเกิดได้ ควรเก็บไว้ดูเอง</p>
				<pre>{resultEnvelope(c, r, q, entry)}</pre>
			</details>}
			<p>{disclaimer}</p>
			{!q.picks && (feedback || (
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
			))}
		</article>
	);
}
