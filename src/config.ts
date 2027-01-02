import { deckSize, spreadSize } from "./deckSizes";
import { z } from "zod";
import { guard } from "./catalog";
import { readingError } from "./readings";
export const providers = {
	template: ["local"],
	typhoon: ["typhoon-v2.5-30b-a3b-instruct"],
	gemini: ["gemini-2.5-flash-lite"],
	groq: ["openai/gpt-oss-20b"],
	openrouter: ["openrouter/free"],
	workers_ai: ["@cf/ibm-granite/granite-4.0-h-micro"],
};
export const provider = z.enum([
	"template",
	"typhoon",
	"gemini",
	"groq",
	"openrouter",
	"workers_ai",
]);
export type Provider = z.infer<typeof provider>;
export const fields = ["topic", "facts", "km", "previous"];
const safe = z
	.string()
	.trim()
	.min(1)
	.max(400)
	.refine(
		(s) => !guard(s) && !/[<>]|:\/\/|\$\{|\bsk-|[A-Za-z0-9_]{36,}/.test(s),
	);
const prompt = z
	.string()
	.trim()
	.min(1)
	.max(800)
	.refine(
		(s) =>
			!guard(s) &&
			!/[{}<>]|:\/\/|\$|[A-Za-z0-9_]{36,}/.test(
				s.replace(/\{\{(topic|facts|km|previous)\}\}/g, ""),
			),
	);
export const variants = ["มุมชวนคิด", "สิ่งที่ลองทำได้", "คำถามก่อนตัดสินใจ"];
export const step = z
	.strictObject({
		uid: z.string().max(64),
		role: z.enum(["draft", "review", "polish", "translate", "safety_check"]),
		enabled: z.boolean(),
		provider,
		model: z.string(),
		prompt,
		when: z.enum(["always", "failed", "passed"]),
		onError: z.enum(["template", "next", "fallback"]),
		fallback: provider,
		timeout: z.int().min(500).max(4000),
		attempts: z.int().min(1).max(2),
		tokens: z.int().min(32).max(400),
		temperature: z.number().min(0).max(1),
		variant: z.int().min(0).max(2),
	})
	.refine(
		(s) =>
			providers[s.provider].includes(s.model) &&
			!(s.onError === "fallback" && s.fallback === s.provider),
	);
export type Step = z.infer<typeof step>;
export function makeStep(role: Step["role"] = "draft"): Step {
	return {
		uid: role,
		role,
		enabled: true,
		provider: "template",
		model: "local",
		prompt:
			"เลือกมุมชวนคิดจาก {{topic}} และ {{facts}} ตาม {{km}} ตรวจผลก่อนหน้า {{previous}}",
		when: role === "polish" ? "failed" : "always",
		onError: "template",
		fallback: "template",
		timeout: 4000,
		attempts: 1,
		tokens: 128,
		temperature: 0.2,
		variant: 0,
	};
}
const steps = z
	.array(step)
	.min(1)
	.max(6)
	.refine((xs) => {
		const s = xs.filter((x) => x.enabled);
		return (
			new Set(xs.map((x) => x.uid)).size === xs.length &&
			s[0]?.role === "draft" &&
			s[0].when === "always" &&
			s.filter((x) => x.role === "draft").length === 1
		);
	});
const unique = (xs: { id: string }[]) =>
	new Set(xs.map((a) => a.id)).size === xs.length;
const id = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/);
export const km = z
	.strictObject({
		id,
		system: z.enum(["thai", "life", "bazi", "western", "cards", "glossary"]),
		topic: z.enum(["work", "love", "money", "choice", "today", "all"]),
		value: z.int().min(0).max(12).optional(),
		title: safe,
		text: safe,
		source: z.literal("DD-ORIGINAL"),
		section: safe.refine((x) => x.length >= 8),
		rights: z.literal("original"),
		verified: z.boolean(),
	})
	.refine(
		(x) =>
			x.value === undefined ||
			(x.system === "life"
				? x.value >= 1
				: x.system === "bazi"
					? x.value < 10
					: (x.system === "thai" || x.system === "western") && x.value < 12),
	);
export const custom = z
	.array(z.strictObject({ id, name: safe, meaning: safe }))
	.min(5)
	.max(60)
	.refine(unique);
export const schema = z.strictObject({
	general: steps,
	overview: steps,
	single: steps,
	rules: z.array(km).max(60).refine(unique),
	custom: z.union([z.tuple([]), custom]),
	readings: z
		.record(z.string(), z.string().trim())
		.refine((x) => Object.entries(x).every(([key, text]) => !readingError(key, text))),
	credit: safe,
	limits: z.strictObject({
		general: z.int().min(1).max(5),
		overview: z.literal(1),
		effective: z.iso.date(),
		previous: z.int().min(1).max(5),
	}),
	routes: z
		.array(
			z.strictObject({
				id: provider,
				enabled: z.boolean(),
				rpm: z.int().min(1).max(5),
				rpd: z.int().min(1).max(30),
			}),
		)
		.length(6)
		.refine(unique),
	blocked: z.array(safe).max(20),
	notice: safe,
	digitOffset: z.int().min(0).max(9),
	swatches: z.array(z.string().regex(/^#[a-fA-F0-9]{6}$/)).length(7),
});
export type Config = z.infer<typeof schema>;
export const defaults: Config = {
	general: [makeStep()],
	overview: [makeStep(), makeStep("review"), makeStep("polish")],
	single: [makeStep()],
	rules: [],
	custom: [],
	readings: {},
	credit: "DooDuang",
	limits: { general: 5, overview: 1, effective: "2026-01-01", previous: 5 },
	routes: provider.options.map((id) => ({
		id,
		enabled: id === "template",
		rpm: 2,
		rpd: 10,
	})),
	blocked: [],
	notice: "เลือกเก็บเฉพาะสิ่งที่มีประโยชน์กับคุณ",
	digitOffset: 0,
	swatches: [
		"#c04942",
		"#f6d464",
		"#e7a4bb",
		"#429167",
		"#eda150",
		"#79bce0",
		"#9864b2",
	],
};
export function quota(c: Config, day: string) {
	return day >= c.limits.effective ? c.limits.general : c.limits.previous;
}
export const input = z
	.strictObject({
		id: z.uuid(),
		picks: z
			.array(z.int().min(0).max(deckSize - 1))
			.length(spreadSize)
			.refine((a) => new Set(a).size === a.length)
			.optional(),
		mode: z.enum(["general", "overview"]),
		topic: z.enum(["work", "love", "money", "choice", "today"]),
		system: z.enum(["thai", "life", "bazi", "western", "cards"]),
		deck: z.enum([
			"",
			"tarot",
			"lenormand",
			"oracle",
			"chinese_cards",
			"custom",
		]),
		count: z.union([z.literal(1), z.literal(3), z.literal(5)]),
		consent: z.boolean(),
		day: z.iso.date(),
		binding: z.string().regex(/^[a-f0-9]{64}$/),
		facts: z.strictObject({
			thai: z.int().min(0).max(11).optional(),
			life: z.int().min(1).max(12).optional(),
			western: z.int().min(0).max(11).optional(),
			bazi: z.int().min(0).max(9).optional(),
		}),
	})
	.refine(
		(v) =>
			(!v.picks ||
				(v.mode === "general" &&
					v.system === "cards" &&
					v.deck === "tarot" &&
					v.count === 1)) &&
			(v.system !== "cards" || !!v.deck) &&
			(v.mode === "overview"
				? Object.keys(v.facts).length >= 2
				: Object.keys(v.facts).length === Number(v.system !== "cards") &&
					(v.system === "cards" || v.system in v.facts)),
	);
export type RequestData = z.infer<typeof input>;
