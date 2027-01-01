import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { entries, domains, cases } from "../src/interpretations/index.ts";
import { contentEdition } from "../src/catalog.ts";
const units = new Map(),
	links = [],
	subjects = [],
	sample = [];
for (const entry of entries()) {
	const { id, system_id, school_id, source_id, rule_id, content_version } =
		entry;
	const [, topic, s, l, t] = id.split(".");
	const fields = {
		advice: [topic, s],
		guidance: [l, t],
		insight: [topic, s, l],
		check: [l, t],
		action: [topic, s, t],
	};
	const refs = {};
	for (const [part, keys] of Object.entries(fields)) {
		const key = [part, ...keys].join(".");
		const text = entry[part];
		assert(!units.has(key) || units.get(key).text === text);
		units.set(key, {
			id: key,
			part,
			text,
			system_id,
			school_id,
			source_id,
			rule_id,
			content_version,
			example: ["insight", "check", "action"].includes(part),
		});
		refs[part] = key;
	}
	links.push({ id, refs });
	if (l === "0" && t === "0")
		subjects.push({
			id: topic + "." + s,
			name: entry.subject,
			text: entry.subject + " " + entry.advice,
		});
}
assert.equal(units.size, 1830);
assert.equal(new Set([...units.values()].map((u) => u.text)).size, 1830);
assert.equal(links.length, 5700);
for (const k of domains) {
	const lines = readFileSync("tests/q-" + k + ".txt", "utf8")
		.trim()
		.split(/\r?\n/);
	assert.equal(lines.length, cases[k].length);
	for (const [i, line] of lines.entries()) {
		const pair = line.split("|");
		assert.equal(pair.length, 2);
		for (const [j, q] of pair.entries()) {
			assert(q.trim());
			sample.push({
				id: k + "." + i,
				kind: j ? "paraphrase" : "direct",
				q: q.trim(),
			});
		}
	}
}
assert.equal(new Set(sample.map((x) => x.q)).size, 190);
const dir = ".local/q/";
mkdirSync(dir, { recursive: true });
const lib = JSON.stringify({
	edition: contentEdition,
	subjects,
	units: [...units.values()],
	links,
});
writeFileSync(dir + "km.json", lib);
writeFileSync(dir + "evaluation.json", JSON.stringify(sample));
console.log({
	subjects: subjects.length,
	units: units.size,
	links: links.length,
	queries: sample.length,
	sha: createHash("sha256").update(lib).digest("hex"),
});
