import { lifeSources } from "./Traditions";
import { lunarWindow, folioMatches } from "./almanacKnowledge";
import type { selected } from "./DeepReading";
import { retrieve } from "./reflections";
import { synthesize } from "./synthesis";
import {
	thai,
	life,
	western,
	bazi,
	normalize,
	symbol,
	type Profile,
} from "./engines";
import {
	sourceEdition,
	evidence,
	type Source,
	type System,
} from "./catalog";
import type { Receipt } from "./client";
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
	if (q.deck)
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
