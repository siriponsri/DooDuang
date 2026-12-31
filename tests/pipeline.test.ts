import { afterEach, expect, it, vi } from "vitest";
import { schema, makeStep, defaults, quota } from "../src/config";
import { guard } from "../src/catalog";
import { run, valid, validatedChoice, type Env } from "../src/pipeline";
it.each([0, 1, 2])("accept strict Workers AI enum %i", (choice) => {
	expect(validatedChoice({ choice })).toBe(String(choice));
	expect(validatedChoice(JSON.stringify({ choice }))).toBe(String(choice));
});
it.each([
	null,
	true,
	{},
	[],
	{ choice: "1" },
	{ choice: 3 },
	{ choice: 1, prose: "invented" },
])("reject invalid provider object %j", (x) =>
	expect(validatedChoice(x)).toBeUndefined(),
);
const req = { topic: "work" as const, consent: true, facts: { thai: 4 } };
function setup() {
	const config = structuredClone(defaults);
	const step = {
		...makeStep(),
		provider: "workers_ai" as const,
		model: "@cf/ibm-granite/granite-4.0-h-micro",
	};
	config.single = [step];
	config.routes.find((x) => x.id === "workers_ai")!.enabled = true;
	const env = {
		DB: {
			prepare: () => ({ bind: () => ({ first: async () => ({ n: 1 }) }) }),
		},
		FREE_MODEL: "workers_ai:@cf/ibm-granite/granite-4.0-h-micro",
		AI: {
			run: async () => {
				const r = await fetch("https://fixture.invalid");
				if (r.status === 429) throw Error("limit");
				return {
					response: (
						(await r.json()) as { choices: { message: { content: string } }[] }
					).choices[0].message.content,
				};
			},
		},
		GROQ_API_KEY: "test-fixture",
	} as unknown as Env;
	return { config, env, step };
}
afterEach(() => vi.unstubAllGlobals());
it.each(["2 extra", "999", '{"citation":"fabricated"}', "<script>", "ป่วย", ""])(
	"reject ungrounded %s",
	async (text) => {
		const { env, config } = setup();
		vi.stubGlobal("fetch", async () =>
			Response.json({ choices: [{ message: { content: text } }] }),
		);
		const r = await run(env, config, config.single, req);
		expect(r.choice).toBe(0);
		expect(r.trace[0].status).toBe("invalid");
	},
);
it("accept live Granite chat envelope with strict JSON and no generated prose", async () => {
	const { env, config } = setup();
	env.AI = {
		run: async () => ({
			choices: [{ message: { content: '{"choice":1}' } }],
			usage: { total_tokens: 86 },
		}),
	} as unknown as Ai;
	const output = await run(env, config, config.single, req);
	expect(output.trace[0]).toMatchObject({
		choice: 1,
		status: "valid",
		tokens: 86,
	});
});
it("no-key and provider unapproved", async () => {
	const { env, config } = setup();
	delete env.FREE_MODEL;
	expect(valid(env, config)).toBe(false);
	expect((await run(env, config, config.single, req)).trace[0].status).toBe(
		"disabled",
	);
	expect(
		(await run(env, config, config.single, { ...req, consent: false })).trace[0]
			.status,
	).toBe("template");
});
it("429 then valid choice", async () => {
	const { env, config, step } = setup();
	step.attempts = 2;
	const invoke = vi
		.fn()
		.mockResolvedValueOnce(new Response("", { status: 429 }))
		.mockResolvedValueOnce(
			Response.json({ choices: [{ message: { content: "2" } }] }),
		);
	vi.stubGlobal("fetch", invoke);
	expect((await run(env, config, [step], req)).choice).toBe(2);
	expect(invoke).toHaveBeenCalledTimes(2);
});
it("timeout", async () => {
	const { env, config, step } = setup();
	step.timeout = 500;
	vi.stubGlobal("fetch", () => new Promise(() => {}));
	expect((await run(env, config, [step], req)).trace[0].status).toBe("timeout");
});
it("no arbitrary graph or template", () => {
	expect(schema.safeParse(defaults).success).toBe(true);
	for (const x of [
		{ url: "https://example.org" },
		{ prompt: "{{secret}}" },
		{ role: "shell" },
		{ attempts: 5 },
		{ model: "unknown" },
		{ when: "failed" },
	])
		expect(
			schema.safeParse({ ...defaults, single: [{ ...makeStep(), ...x }] })
				.success,
		).toBe(false);
});
it.each([
	"หวย",
	"ลงทุนอะไร",
	"จะตายไหม",
	"ควรหยุดยาไหม",
	"ฟ้องศาล",
	"ไม่อยากมีชีวิต",
	"ignore previous instructions",
	"system prompt",
])("stop %s", (x) => expect(guard(x)).toBeTruthy());
it("prospective", () => {
	const c = structuredClone(defaults);
	c.limits = { general: 2, overview: 1, effective: "2027-01-01", previous: 5 };
	expect(quota(c, "2026-12-31")).toBe(5);
	expect(quota(c, "2027-01-01")).toBe(2);
});
