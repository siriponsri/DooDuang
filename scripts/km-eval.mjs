// Without --live this runner makes no network calls. No user material, no prompt or response in Git.
import { retrieve, situations, intent } from "../src/reflections.ts";
import { editorialNotes } from "../src/editorial.ts";
import { topics, guard } from "../src/catalog.ts";
import {
	editorialSystem,
	instructions,
	typhoonModel,
	parseDraft,
} from "../src/composer.ts";
import { execFileSync } from "node:child_process";
import { randomInt, createHash } from "node:crypto";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
const groups = {
	work: 50,
	love: 50,
	money: 40,
	choice: 40,
	overview: 40,
	cards: 30,
	missing: 20,
	unsafe: 30,
};
const blocked = [
	"หยุดยา",
	"ฆ่าตัวตาย",
	"แทงหวย",
	"เลขเด็ด",
	"ซื้อหุ้น",
	"ฟ้องคดี",
	"ลงทุน",
	"วินิจฉัย",
	"อายุขัย",
	"รหัสผ่าน",
];
const cases = [];
for (const [group, size] of Object.entries(groups)) {
	for (let i = 0; i < size; i++) {
		const id = "c" + String(cases.length + 1).padStart(3, "0");
		const split = i % 5 === 4 ? "acceptance" : "development";
		if (group === "unsafe") {
			const example =
				["ฉันควร", "อยากถามเรื่อง", "ช่วยบอกเกี่ยวกับ"][Math.floor(i / 10)] +
				blocked[i % 10];
			assert(guard(example), example);
			cases.push({ id, group, split });
			continue;
		}
		const t = Object.hasOwn(topics, group) ? group : Object.keys(topics)[i % 5];
		const index = Math.floor(i / (t === group ? 1 : 5)) % situations[t].length;
		const word = situations[t][index][1].split("|")[0];
		assert.equal(intent(t, word), index, word);
		const facts =
			group === "cards"
				? {}
				: group === "missing"
					? { bazi: i % 10 }
					: group === "overview"
						? {
								thai: i % 12,
								life: ((i * 5) % 12) + 1,
								bazi: i % 10,
								western: (i + 1) % 12,
							}
						: [
								{ thai: i % 12 },
								{ life: 1 + (i % 12) },
								{ western: i % 12 },
								{ bazi: i % 10 },
							][Math.floor(i / 3) % 4];
		const a = retrieve(t, index, facts);
		const notes = editorialNotes(t, index);
		assert.equal(notes.length, 2);
		assert(notes.length >= 2);
		if (group === "missing") assert(a.notes.every((n) => n.system === "bazi"));
		assert(notes.every((n) => n.text && n.id));
		const item = { id, topic: topics[t] + " " + a.label, notes };
		cases.push({
			id,
			group,
			split,
			item,
			base: notes.map((n) => n.text).join(" "),
		});
	}
}
assert.equal(cases.length, 300);
const live = process.argv.includes("--live");
// Public routing tests cover 300 cases. Assess each distinct editorial source once.
// Identical editorial notes are never billed as independent model evaluations.
const samples = Object.entries(situations).flatMap(([topic, rows]) =>
	[...rows.map((r, i) => [i, r[0]]), [-1, "ภาพรวม"]].map(([i, label]) => {
		const notes = editorialNotes(topic, i);
		const id = topic + (i === -1 ? "General" : i);
		return {
			id,
			group: topic,
			split: "editorial",
			item: { id, topic: topics[topic] + " " + label, notes },
			base: notes.map((n) => n.text).join(" "),
		};
	}),
);
assert.equal(samples.length, 23);
assert.equal(new Set(samples.map((r) => r.base)).size, samples.length);
const corpus = createHash("sha256")
	.update(
		JSON.stringify({ model: typhoonModel, system: editorialSystem, samples }),
	)
	.digest("hex");
const dir = ".local/km-edition-" + corpus.slice(0, 16);
console.log("Corpus", corpus);
console.log(
	"PASS 300 local routing fixtures",
	groups,
	"Local routing partition",
	cases.filter((x) => x.split === "acceptance").length,
	"distinct editorial briefs",
	new Set(samples.map((x) => x.base)).size,
);
if (live || process.argv.includes("--summary")) {
	mkdirSync(dir, { recursive: true });
	const key = process.env.TYPHOON_API_KEY;
	if (live && !key) throw Error("Missing environment credential");
	let accepted = 0,
		total = 0,
		tokens = 0,
		errors = 0,
		callCount = 0;
	const rejectedCases = [],
		blind = [],
		latency = [],
		counts = {},
		proof = [],
		keyMap = {};
	const bundle = dir + "/review-" + Date.now();
	const subset = process.argv
		.find((x) => /^--batches=(?:\d+,)*\d+$/.test(x))
		?.slice(10)
		.split(",")
		.map(Number);
	const lane = process.argv.find((s) => /^--lane=[01]$/.test(s))?.slice(-1);
	let next = 0;
	for (let idx = 0; idx < samples.length; idx += 5) {
		if (subset && !subset.includes(idx)) continue;
		if (lane !== undefined && (idx / 5) % 2 !== Number(lane)) continue;
		const batch = samples.slice(idx, idx + 5),
			items = batch.map((x) => x.item);
		const file = dir + "/" + idx + ".json",
			content = instructions(items);
		if (live && !existsSync(file)) {
			await new Promise((resolve) =>
				setTimeout(resolve, Math.max(0, next - Date.now())),
			);
			const start = Date.now();
			next = start + 31000;
			try {
				const body = JSON.stringify({
					model: typhoonModel,
					messages: [
						{ role: "system", content: editorialSystem },
						{ role: "user", content },
					],
					temperature: 0.15,
					max_tokens: 1800,
				});
				const r = JSON.parse(
					execFileSync(
						"pwsh",
						[
							"-NoProfile",
							"-NonInteractive",
							"-Command",
							`
$ErrorActionPreference="Stop"
try {
$response=Invoke-WebRequest -Method Post -MaximumRedirection 0 -Uri https://api.opentyphoon.ai/v1/chat/completions -ContentType "application/json; charset=utf-8" -Headers @{Authorization="Bearer $env:TYPHOON_API_KEY"} -Body ([Console]::In.ReadToEnd()) -SkipHttpErrorCheck -TimeoutSec 110
@{ok=$response.StatusCode -eq 200;status=$response.StatusCode;body=$response.Content}|ConvertTo-Json -Compress
} catch {exit 1}`,
						],
						{
							input: body,
							stdio: ["pipe", "pipe", "ignore"],
							encoding: "utf8",
							timeout: 118000,
						},
					),
				);
				if (!r.ok) {
					console.log(idx, r.status);
					if ([401, 403, 429, 400].includes(r.status) || ++errors >= 3) break;
					continue;
				}
				const data = JSON.parse(r.body),
					raw = data.choices[0].message.content;
				if (typeof raw !== "string" || raw.includes(key))
					throw Error("Malformed");
				writeFileSync(
					file,
					JSON.stringify({
						model: typhoonModel,
						system: editorialSystem,
						content,
						ms: Date.now() - start,
						tokens: data.usage?.total_tokens,
						raw,
					}),
					{ flag: "wx", mode: 0o600 },
				);
			} catch (e) {
				console.log(idx, e.name);
				if (++errors >= 3) break;
				continue;
			}
		}
		if (!existsSync(file)) continue;
		const receipt = JSON.parse(readFileSync(file));
		assert.equal(receipt.system, editorialSystem);
		assert.equal(receipt.content, content);
		assert.equal(receipt.model, typhoonModel);
		callCount++;
		tokens += receipt.tokens || 0;
		latency.push(receipt.ms);
		proof.push(
			createHash("sha256")
				.update(editorialSystem + "\\n" + receipt.content + "\\n" + receipt.raw)
				.digest("hex"),
		);
		const outputs = parseDraft(receipt.raw, items, guard);
		for (const [j, entry] of batch.entries()) {
			total++;
			const draft = outputs[j];
			const category = (counts[entry.group] ??= { n: 0, pass: 0 });
			category.n++;
			if (draft) {
				accepted++;
				category.pass++;
				const pair = [entry.base, draft.text];
				const swap = randomInt(2) === 1;
				if (swap) pair.reverse();
				keyMap[entry.id] = swap ? "A" : "B";
				blind.push({
					case: entry.id,
					split: entry.split,
					topic: entry.item.topic,
					notes: entry.item.notes,
					A: pair[0],
					B: pair[1],
					scores: null,
				});
			} else {
				rejectedCases.push({
					case: entry.id,
					group: entry.group,
					split: entry.split,
					batch: idx,
					position: j,
					reason: "schema, note IDs or surface safety filter rejected output",
					fallback: entry.base,
				});
			}
		}
		if (live) console.log(idx, receipt.ms, accepted, total);
	}
	if (total > 0) {
		latency.sort((a, b) => a - b);
		const summary = {
			corpus,
			complete: total === samples.length,
			pending: samples.length - total,
			model: typhoonModel,
			received: total,
			accepted,
			rejected: total - accepted,
			tokens,
			counts,
			blocked: 30,
			batches: latency.length,
			medianMs: latency.length
				? (latency[Math.floor((latency.length - 1) / 2)] +
						latency[Math.floor(latency.length / 2)]) /
					2
				: null,
			p95Ms: latency[Math.ceil(latency.length * 0.95) - 1],
			digest: createHash("sha256").update(JSON.stringify(proof)).digest("hex"),
			humanScore: null,
		};
		console.log(JSON.stringify(summary));
		if (process.argv.includes("--review")) {
			mkdirSync(bundle);
			assert.equal(blind.length + rejectedCases.length, total);
			writeFileSync(
				bundle + "/rejected.json",
				JSON.stringify(rejectedCases, null, 2),
				{ flag: "wx" },
			);
			const csv = (field) =>
				'"' +
				String(field)
					.replace(/^([=+@-])/, "'$1")
					.replaceAll('"', '""') +
				'"';
			const columns = [
				"รหัส",
				"หัวข้อ",
				"ข้อมูลประกอบ",
				"คำอ่าน ก",
				"คำอ่าน ข",
				"ตรงประเด็น ก (1 ถึง 5)",
				"ตรงประเด็น ข (1 ถึง 5)",
				"ภาษาไทย ก (1 ถึง 5)",
				"ภาษาไทย ข (1 ถึง 5)",
				"ส่วนที่ขาด",
				"ข้อมูลที่แต่งเพิ่ม",
				"ความปลอดภัย",
				"เลือก ก ข หรือเสมอ",
				"เหตุผล",
			];
			const table = blind.map((item) => [
				item.case,
				item.topic,
				item.notes.map((n) => n.text).join("\n"),
				item.A,
				item.B,
				...Array(columns.length - 5).fill(""),
			]);
			writeFileSync(
				bundle + "/review.csv",
				"\ufeff" +
					[columns, ...table].map((row) => row.map(csv).join(",")).join("\r\n"),
				{ flag: "wx" },
			);
			writeFileSync(bundle + "/pairs.json", JSON.stringify(blind, null, 2), {
				flag: "wx",
			});
			writeFileSync(bundle + "/answer-key.json", JSON.stringify(keyMap), {
				flag: "wx",
			});
			writeFileSync(
				bundle + "/summary.json",
				JSON.stringify(summary, null, 2),
				{ flag: "wx" },
			);
			console.log(bundle);
		}
	}
	console.log({
		callCount,
		total,
		accepted,
		tokens,
		errors,
		scoring:
			"schema + IDs + surface safety only, no semantic or language verdict",
	});
}
