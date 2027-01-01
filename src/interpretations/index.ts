import { advice } from "./voice.ts";
import { workAngles } from "./workAngles.ts";
import { workActions } from "./workActions.ts";
import { loveAngles } from "./loveAngles.ts";
import { loveActions } from "./loveActions.ts";
import { moneyAngles } from "./moneyAngles.ts";
import { moneyActions } from "./moneyActions.ts";
import { choiceAngles } from "./choiceAngles.ts";
import { choiceActions } from "./choiceActions.ts";
import { todayAngles } from "./todayAngles.ts";
import { todayActions } from "./todayActions.ts";
import { guidance, criteria, stages, lenses } from "./criteria.ts";
import { contentEdition, topics } from "../catalog.ts";
import type { RequestData } from "../config";
import type { Topic } from "../reflections";
export { stages, lenses };
export const domains = Object.keys(topics) as Topic[];
const observations: Record<Topic, readonly (readonly string[])[]> = {
	work: workAngles,
	love: loveAngles,
	money: moneyAngles,
	choice: choiceAngles,
	today: todayAngles,
};
export const cases: Record<Topic, readonly (readonly string[])[]> = {
	work: workActions,
	love: loveActions,
	money: moneyActions,
	choice: choiceActions,
	today: todayActions,
};

export function interpret(
	topic: Topic,
	subject: number,
	lens: number,
	stage: number,
) {
	const row = cases[topic]?.[subject];
	const insight = observations[topic]?.[subject]?.[lens];
	const check = criteria[lens]?.[stage];
	if (!row || !insight || !check || !row[stage + 1])
		throw RangeError("Unknown editorial entry");
	return {
		system_id: "reflection",
		school_id: "creative",
		source_id: "DD-ORIGINAL",
		content_version: contentEdition,
		rule_id: "reflection.situation.v1",
		id: ["deep", topic, subject, lens, stage].join("."),
		domain: topics[topic],
		subject: row[0],
		lens: lenses[lens],
		stage: stages[stage],
		advice: advice[topic][subject],
		guidance: guidance[lens][stage],
		insight,
		check,
		action: row[stage + 1],
	};
}
export type Entry = ReturnType<typeof interpret>;
export function citation(entry: Entry) {
	const { source_id, content_version, system_id, school_id, rule_id, id } =
		entry;
	return { source_id, content_version, system_id, school_id, rule_id, id };
}
export function* entries() {
	for (const topic of domains)
		for (const subject of cases[topic].keys())
			for (const lens of lenses.keys())
				for (const stage of stages.keys())
					yield interpret(topic, subject, lens, stage);
}

// One-based perspective numbers in published deck order. Major Arcana starts at 00.
// The first card supplies a theme only. Its orientation remains part of the actual card text.
const bySuit: Record<string, number[]> = {
	major: [
		1, 1, 12, 4, 6, 9, 7, 1, 4, 12, 9, 7, 12, 8, 10, 8, 8, 11, 3, 5, 9, 10,
	],
	wands: [1, 9, 10, 4, 3, 5, 7, 3, 12, 8, 9, 1, 5, 10],
	cups: [4, 7, 11, 12, 4, 4, 9, 8, 5, 4, 3, 4, 4, 7],
	swords: [3, 12, 4, 12, 7, 9, 8, 8, 12, 12, 9, 1, 3, 7],
	pentacles: [1, 6, 11, 2, 11, 7, 10, 6, 5, 2, 9, 10, 4, 2],
	lenormand: [
		3, 1, 9, 4, 10, 3, 8, 12, 5, 1, 6, 3, 1, 6, 2, 9, 1, 11, 12, 11, 6, 9, 2, 4,
		7, 9, 3, 11, 11, 12, 5, 4, 1, 2, 10, 8,
	],
	oracle: [1, 9, 10, 3, 5, 12, 8, 6, 2, 9, 4, 1],
	chinese: [1, 10, 6, 9, 1, 2, 11, 12, 4, 3, 10, 5],
};
export function perspective(
	q: Pick<RequestData, "facts" | "deck">,
	cardId?: string,
) {
	const f = q.facts;
	if (f.thai !== undefined)
		return { lens: f.thai, via: "ผังไทย", fact: "thai", value: f.thai };
	if (f.life !== undefined)
		return {
			lens: [12, 11, 6, 8, 9, 2, 10, 6, 11, 1, 5, 9][f.life - 1] - 1,
			via: "กราฟชีวิต",
			fact: "life",
			value: f.life,
		};
	if (f.western !== undefined)
		return {
			lens: f.western,
			via: "ผังตะวันตก",
			fact: "western",
			value: f.western,
		};
	if (f.bazi !== undefined)
		return {
			lens: [10, 9, 3, 6, 4, 10, 7, 6, 9, 12][f.bazi] - 1,
			via: "ผังจีน",
			fact: "bazi",
			value: f.bazi,
		};
	if (cardId && q.deck !== "custom") {
		const [s, n] = cardId.split("-");
		const ordinal = Number(n) - (s === "major" ? 0 : 1);
		const mapped = bySuit[s]?.[ordinal];
		if (mapped)
			return { lens: mapped - 1, via: "ไพ่ใบแรก", fact: q.deck, value: cardId };
	}
	return null;
}
