import { fitsVoice } from "../src/thaiVoice.ts";
import { entries } from "../src/interpretations/index.ts";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const sha = (text) => createHash("sha256").update(text).digest("hex");
export function receipt(save = false) {
	const all = [...entries()];
	assert.equal(all.length, 5700);
	const unique = (k) => new Set(all.map((x) => x[k])).size;
	const counts = {
		domain: 5,
		subject: 95,
		lens: 12,
		stage: 5,
		advice: 95,
		guidance: 60,
		insight: 1140,
		check: 60,
		action: 475,
		id: 5700,
	};
	for (const [k, n] of Object.entries(counts)) assert.equal(unique(k), n, k);
	const texts = all.map((x) =>
		[x.advice, x.guidance, x.insight, x.check, x.action].join("\n"),
	);
	assert.equal(new Set(texts.map((t) => t.replace(/\s/g, ""))).size, 5700);
	for (const [i, t] of texts.entries()) {
		assert(t.split("\n").every(fitsVoice), all[i].id);
		assert.match(t, /^[ก-๙ \n]+$/u);
		assert(
			!/เจ้าชะตา|ราศี|ลัคนา|รับประกันผล|เสี่ยงโชค|พนัน|ลงทุน|หวย|รักษาโรค|คำทำนาย/.test(
				t,
			),
			all[i].id,
		);
		assert(t.length >= 140, all[i].id);
	}
	const lines = all.map((x) => JSON.stringify(x));
	const hashes = lines.map(sha);
	const summary = {
		...counts,
		minimum: Math.min(...texts.map((t) => t.length)),
		maximum: Math.max(...texts.map((t) => t.length)),
		sha256: sha(lines.join("\n") + "\n"),
	};
	if (save) {
		const out = ".local/k5/";
		mkdirSync(out, { recursive: true });
		const headers = [
			"รหัสบทอ่าน",
			"หมวด",
			"เรื่อง",
			"มุมอ่าน",
			"สถานการณ์",
			"คำแนะนำตามเรื่องที่เลือก",
			"ข้อควรทำตามเงื่อนไข",
			"ตัวอย่างประกอบ",
			"คำถามชวนคิด",
			"วิธีรับมือในตัวอย่าง",

			"ที่มา",
			"ฉบับ",
			"กฎ",
			"ระบบ",
			"สำนัก",
			"SHA256",
		];
		const csv = all.map((x, i) => [
			x.id,
			x.domain,
			x.subject,
			x.lens,
			x.stage,
			x.advice,
			x.guidance,
			x.insight,
			x.check,
			x.action,

			x.source_id,
			x.content_version,
			x.rule_id,
			x.system_id,
			x.school_id,
			hashes[i],
		]);
		writeFileSync(
			out + "readings.csv",
			"\uFEFF" +
				[headers, ...csv]
					.map((row) =>
						row.map((v) => '"' + v.replaceAll('"', '""') + '"').join(","),
					)
					.join("\r\n") +
				"\r\n",
		);
		writeFileSync(out + "readings.jsonl", lines.join("\n") + "\n");
	}
	return summary;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
	console.log(receipt(process.argv.includes("--export")));
