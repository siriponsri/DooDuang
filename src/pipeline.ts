import {
	type Config,
	type Step,
	type Provider,
	providers,
	type RequestData,
} from "./config";
export type Env = {
	DB: D1Database;
	SESSION_SECRET: string;
	AI?: Ai;
	TYPHOON_API_KEY?: string;
	TYPHOON_LAB?: string;
	TYPHOON_EDITOR?: string;
	FREE_MODEL?: string;
	RELEASE?: string;
};
export const secrets: Record<Provider, string> = {
	typhoon: "TYPHOON_API_KEY",
	groq: "GROQ_API_KEY",
	gemini: "GEMINI_API_KEY",
	openrouter: "OPENROUTER_API_KEY",
	workers_ai: "AI",
	template: "",
};
const key = (env: Env, id: Provider) =>
	(env as unknown as Record<string, string>)[secrets[id]];
export function status(env: Env, id: Provider) {
	return {
		present: id === "template" || !!key(env, id),
		allowed:
			id === "template" ||
			(id === "workers_ai" &&
				env.FREE_MODEL === "workers_ai:@cf/ibm-granite/granite-4.0-h-micro" &&
				providers.workers_ai.length === 1 &&
				providers.workers_ai[0] === "@cf/ibm-granite/granite-4.0-h-micro"),
		secret: secrets[id],
	};
}
export function valid(env: Env, config: Config) {
	const ok = (id: Provider) => {
		const s = status(env, id);
		return (
			id === "template" ||
			(s.allowed &&
				s.present &&
				config.routes.some((r) => r.id === id && r.enabled))
		);
	};
	return (
		config.routes.every((r) => !r.enabled || ok(r.id)) &&
		[...config.single, ...config.general, ...config.overview].every(
			(s) =>
				!s.enabled ||
				(ok(s.provider) && (s.onError !== "fallback" || ok(s.fallback))),
		) &&
		config.rules.every(
			(r) =>
				r.verified &&
				r.source === "DD-ORIGINAL" &&
				r.rights === "original" &&
				r.section.length >= 8,
		) &&
		(!config.custom.length ||
			(config.credit !== "DooDuang" && config.credit.length >= 8))
	);
}
export const budgetSql =
	"INSERT INTO limits(k,n,expires) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 WHERE n<? RETURNING n";
export async function spend(db: D1Database, k: string, n: number, ttl: number) {
	return !!(await db
		.prepare(budgetSql)
		.bind(k, Date.now() + ttl, n)
		.first());
}
// Extract a single enum only. Ignore no additional properties or generated prose.
export function validatedChoice(value: unknown): string | undefined {
	if (typeof value === "string") {
		if (/^[012]$/.test(value.trim())) return value.trim();
		try {
			value = JSON.parse(value);
		} catch {
			return undefined;
		}
	}
	if (
		!value ||
		typeof value !== "object" ||
		Array.isArray(value) ||
		Object.keys(value).length !== 1 ||
		!Object.hasOwn(value, "choice")
	)
		return undefined;
	const choice = (value as { choice: unknown }).choice;
	return typeof choice === "number" && [0, 1, 2].includes(choice)
		? String(choice)
		: undefined;
}
export async function adapter(
	env: Env,
	s: Step,
	message: string,
	signal: AbortSignal,
) {
	const model = s.model;
	if (!providers[s.provider].includes(model)) throw Error("model");
	if (s.provider === "workers_ai") {
		const r = (await env.AI!.run(model as Parameters<Ai["run"]>[0], {
			messages: [{ role: "user", content: message }],
			response_format: {
				type: "json_schema",
				json_schema: {
					type: "object",
					properties: { choice: { type: "integer", enum: [0, 1, 2] } },
					additionalProperties: false,
					required: ["choice"],
				},
			},
			max_tokens: s.tokens,
			temperature: s.temperature,
		})) as {
			response?: unknown;
			choices?: { message?: { content?: unknown } }[];
			usage?: { total_tokens: number };
		};
		// Granite's live chat endpoint uses the OpenAI-compatible envelope.
		const payload =
			r.response ??
			(r.choices?.length === 1 ? r.choices[0]?.message?.content : undefined);
		return { text: validatedChoice(payload), tokens: r.usage?.total_tokens };
	}
	const urls = {
		groq: "https://api.groq.com/openai/v1/chat/completions",
		typhoon: "https://api.opentyphoon.ai/v1/chat/completions",
		openrouter: "https://openrouter.ai/api/v1/chat/completions",
		gemini:
			"https://generativelanguage.googleapis.com/v1beta/models/" +
			model +
			":generateContent",
	};
	if (s.provider === "template") throw Error("local");
	const g = s.provider === "gemini",
		secret = key(env, s.provider);
	const res = await fetch(urls[s.provider], {
		signal,
		method: "POST",
		redirect: "error",
		headers: {
			"content-type": "application/json",
			...(g
				? { "x-goog-api-key": secret }
				: { Authorization: "Bearer " + secret }),
		},
		body: JSON.stringify(
			g
				? {
						contents: [{ parts: [{ text: message }] }],
						generationConfig: {
							maxOutputTokens: s.tokens,
							temperature: s.temperature,
						},
					}
				: {
						model,
						messages: [{ role: "user", content: message }],
						max_tokens: s.tokens,
						temperature: s.temperature,
					},
		),
	});
	if (!res.ok) throw Error(res.status === 429 ? "limit" : "provider");
	const x = (await res.json()) as {
		candidates?: { content: { parts: { text: string }[] } }[];
		usageMetadata?: { totalTokenCount: number };
		choices?: { message: { content: string } }[];
		usage?: { total_tokens: number };
	};
	return g
		? {
				text: x.candidates?.[0].content.parts[0].text,
				tokens: x.usageMetadata?.totalTokenCount,
			}
		: { text: x.choices?.[0].message.content, tokens: x.usage?.total_tokens };
}
export type Trace = {
	role: string;
	model: string;
	status: string;
	ms: number;
	tokens?: number;
	choice: number;
};
export async function run(
	env: Env,
	cfg: Config,
	steps: Step[],
	q: Pick<RequestData, "consent" | "facts" | "topic">,
	lab = false,
) {
	const trace: Trace[] = [];
	let choice = 0,
		failed = false,
		calls = 0;
	const start = Date.now(),
		day = Math.floor(start / 86400000);
	for (const step of steps) {
		if (
			!step.enabled ||
			(step.when === "failed" && !failed) ||
			(step.when === "passed" && failed)
		)
			continue;
		const list: Step[] = Array(step.attempts).fill(step);
		if (step.onError === "fallback")
			list.push({
				...step,
				provider: step.fallback,
				model: providers[step.fallback][0],
			});
		for (const s of list) {
			const t = Date.now(),
				id = s.provider;
			const log = (status: string, tokens?: number) =>
				trace.push({
					role: s.role,
					model: s.model,
					status,
					ms: Date.now() - t,
					tokens,
					choice,
				});
			if (id === "template" || !q.consent) {
				if (s.role === "draft" || s.role === "polish") choice = s.variant;
				failed = false;
				log("template");
				break;
			}
			const route = cfg.routes.find((r) => r.id === id),
				st = status(env, id);
			failed = true;
			if (!route?.enabled || !st.present || !st.allowed) {
				log("disabled");
				continue;
			}
			if (
				++calls > 3 ||
				Date.now() - start > 8000 ||
				!(await spend(env.DB, "ai:" + day, 30, 172800000)) ||
				(lab && !(await spend(env.DB, "lab:" + day, 6, 172800000))) ||
				!(await spend(env.DB, id + ":d:" + day, route.rpd, 172800000)) ||
				!(await spend(
					env.DB,
					id + ":m:" + Math.floor(t / 60000),
					route.rpm,
					120000,
				))
			) {
				log("budget");
				break;
			}
			const values: Record<string, string> = {
				topic: q.topic,
				facts: JSON.stringify(q.facts),
				km: "0 reflect, 1 action, 2 question",
				previous: String(choice),
			};
			const message =
				s.prompt.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k]) +
				(id === "workers_ai"
					? '\nReturn only JSON of the form {"choice":1} with an integer choice from 0, 1 or 2.'
					: "\nReturn just one digit 0, 1 or 2. No prose.");
			const ctrl = new AbortController();
			let timer: ReturnType<typeof setTimeout> | undefined;
			try {
				const result = await Promise.race([
					adapter(env, s, message, ctrl.signal),
					new Promise<never>((_, reject) => {
						timer = setTimeout(() => {
							ctrl.abort();
							reject(Error("timeout"));
						}, s.timeout);
					}),
				]);
				if (!result.text || !/^[012]$/.test(result.text.trim())) {
					log("invalid", result.tokens);
					continue;
				}
				if (s.role === "review" || s.role === "safety_check") {
					if (Number(result.text) !== choice) {
						log("disagree", result.tokens);
						break;
					}
				} else choice = Number(result.text);
				failed = false;
				log("valid", result.tokens);
				break;
			} catch (e) {
				log(
					ctrl.signal.aborted
						? "timeout"
						: e instanceof Error && e.message === "limit"
							? "limit"
							: "error",
				);
			} finally {
				clearTimeout(timer);
			}
		}
		if (failed && step.onError !== "next") {
			choice = 0;
			break;
		}
	}
	return { choice: failed ? 0 : choice, trace };
}
