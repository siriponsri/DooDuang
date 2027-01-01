import { type Config, type RequestData, quota, schema } from "./config";
import { run, type Env } from "./pipeline";
import { dayKey } from "./policy";

export const workflows = ["single", "general", "overview"] as const;
type Workflow = (typeof workflows)[number];
export type Scope = Workflow | "all";

// Construct the same effective configuration before testing, attesting or publishing.
// A scoped rollback restores only its pipeline against the currently active globals.
export function candidate(
	active: Config,
	saved: Config,
	scope: Scope,
	rollback: boolean,
	now: number,
) {
	if (scope !== "all" && !rollback) {
		for (const key of Object.keys(active) as (keyof Config)[]) {
			if (workflows.some((mode) => key === mode)) continue;
			if (JSON.stringify(active[key]) !== JSON.stringify(saved[key]))
				return null;
		}
	}
	const parsed = schema.safeParse(
		scope === "all" ? saved : { ...active, [scope]: saved[scope] },
	);
	if (!parsed.success) return null;
	const cfg = parsed.data;
	if (
		cfg.limits.general !== active.limits.general ||
		cfg.limits.effective !== active.limits.effective ||
		cfg.limits.previous !== active.limits.previous
	) {
		cfg.limits = {
			...cfg.limits,
			effective: dayKey(now + 86400000),
			previous: quota(active, dayKey(now)),
		};
	}
	return cfg;
}

export function testedScope(
	stamp: string | null,
	release: string,
	now: number,
): Scope | null {
	const [scope, version, day, digest] = stamp?.split("|") ?? [];
	if (
		version !== release ||
		day !== dayKey(now) ||
		!/^[a-f0-9]{64}$/.test(digest ?? "")
	)
		return null;
	return scope === "all"
		? scope
		: (workflows.find((mode) => mode === scope) ?? null);
}

export function testPrefix(scope: Scope, release: string, now: number) {
	return [scope, release, dayKey(now), ""].join("|");
}

// Always exercise the public, no-consent path. No network or provider quota is used here.
const cases: Pick<RequestData, "topic" | "facts">[] = [
	{ topic: "work", facts: { thai: 0, life: 1 } },
	{ topic: "love", facts: { western: 11, bazi: 9 } },
	{ topic: "money", facts: { thai: 11, life: 12 } },
	{ topic: "choice", facts: { thai: 5, western: 0 } },
	{ topic: "today", facts: { life: 6, bazi: 0 } },
];
export async function checkLocalPaths(env: Env, cfg: Config) {
	const checks = [];
	for (const mode of workflows) {
		// With consent off there is no external step to fail.
		const expected = cfg[mode].filter((s) => s.enabled && s.when !== "failed");
		const lens = expected
			.filter((s) => s.role === "draft" || s.role === "polish")
			.at(-1)?.variant;
		for (const sample of cases) {
			const facts =
				mode === "overview"
					? sample.facts
					: mode === "single"
						? {}
						: Object.fromEntries(Object.entries(sample.facts).slice(0, 1));
			const res = await run(
				env,
				cfg,
				cfg[mode],
				{ ...sample, facts, consent: false },
				true,
			);
			const passed =
				res.trace.length > 0 &&
				res.trace.length === expected.length &&
				res.trace.every(
					(t, i) => t.status === "template" && t.role === expected[i].role,
				) &&
				res.choice === lens;
			checks.push({ mode, topic: sample.topic, choice: res.choice, passed });
		}
	}
	return checks;
}
