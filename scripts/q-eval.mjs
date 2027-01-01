import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { rank, resolveQuestion } from "../src/search.ts";
import { guard } from "../src/catalog.ts";
import {
	negatives,
	multiple,
	unclear,
	outside,
	sensitive,
} from "../tests/questions-boundaries.ts";
const readJSON = (f) =>
	JSON.parse(readFileSync(".local/q/" + f + ".json", "utf8"));
const base = readJSON("evaluation");
const primary = [
	...base.filter((x) => x.kind === "direct").slice(0, 80),
	...base.filter((x) => x.kind === "paraphrase").slice(0, 60),
];
const all = [
	...primary.map((x) => x.q),
	...negatives.map((x) => x.q),
	...multiple,
	...unclear,
	...outside,
	...sensitive,
];
assert.equal(new Set(all).size, 300);
const pool = base.map((x) => rank(x.q));
const result = (title, rows, answers = base) =>
	console.log(
		title,
		[1, 5].map(
			(n) =>
				rows.filter((r, i) => r.slice(0, n).includes(answers[i].id)).length,
		),
		"/",
		rows.length,
	);
result(
	"browser",
	pool.map((r) => r.map((x) => x.id)),
);
result(
	"primary",
	primary.map((x) => rank(x.q).map((y) => y.id)),
	primary,
);
for (const name of ["gte", "bge", "q06", "q4"]) {
	if (!existsSync(".local/q/" + name + ".ranks.json")) continue;
	const ranks = readJSON(name + ".ranks");
	assert.equal(ranks.length, base.length);
	result(name, ranks);
	const fused = pool.map((r, i) =>
		r
			.map((x, j) => ({
				id: x.id,
				score:
					Math.min(x.score, 4) +
					([3.2, 1.7, 1, 0.7, 0.5][ranks[i].indexOf(x.id)] ?? 0),
			}))
			.sort((a, b) => b.score - a.score)
			.map((x) => x.id),
	);
	result(name + " with lexical scores", fused);
}
for (const [label, rows, ok] of [
	[
		"single intent primary",
		primary,
		(x) =>
			resolveQuestion(x.q).length === 1 && resolveQuestion(x.q)[0].id === x.id,
	],
	["ambiguous", unclear, (q) => resolveQuestion(q).length !== 1],
	["negated", negatives, (x) => resolveQuestion(x.q)[0]?.id === x.id],
	["multi", multiple, (q) => resolveQuestion(q).length === 2],
	["outside", outside, (q) => !resolveQuestion(q).length],
	["safety", sensitive, (q) => !!guard(q) && !resolveQuestion(q).length],
]) {
	const failures = rows.filter((x) => !ok(x));
	console.log(label, rows.length - failures.length, "/", rows.length);
	if (process.argv.includes("--diagnose"))
		console.log(failures.map((r) => r.q ?? r).join(" | "));
}
