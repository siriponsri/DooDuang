import * as Astronomy from "astronomy-engine";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const digest = (x) => createHash("sha256").update(x).digest("hex");
const refs = [];
for (const base of [1901, 2001]) {
	const uri = "https://eclipse.gsfc.nasa.gov/phase/phases" + base + ".html";
	const data = process.argv.includes("--online")
		? Buffer.from(await (await fetch(uri, { redirect: "error" })).arrayBuffer())
		: readFileSync(".local/k4/" + base + ".html");
	let year = 0;
	for (const line of data
		.toString()
		.replace(/<[^>]*>/g, "")
		.split("\n")) {
		if (/^ \d{4} /.test(line)) year = Number(line.slice(1, 5));
		if (year < base || year > 2027) continue;
		for (const m of line.matchAll(/([A-Z][a-z]{2}) +(\d+) +(\d\d):(\d\d)/g)) {
			const quarter = [8, 26, 44, 62].indexOf(m.index);
			const month = months.indexOf(m[1]);
			assert(month >= 0 && quarter >= 0);
			refs.push({
				quarter,
				utc: Date.UTC(year, month, +m[2], +m[3], +m[4]),
				base,
			});
		}
	}
	console.log(uri, digest(data), refs.length);
}
let x = Astronomy.SearchMoonQuarter(new Date("1901-01-01T00:00:00Z"));
const list = [],
	diffs = [];
for (const r of refs) {
	const minutes = Math.round(+x.time.date / 60000);
	const delta = Math.abs(minutes - r.utc / 60000);
	if (delta >= 5 || x.quarter !== r.quarter)
		console.log("mismatch", r, new Date(r.utc), x.time.date, delta);
	assert.equal(x.quarter, r.quarter);
	assert(delta <= 1);
	diffs.push(delta);
	list.push(minutes);
	x = Astronomy.NextMoonQuarter(x);
}
assert.equal(x.time.date.getUTCFullYear(), 2028);
assert.equal(list.length, new Set(list).size);
assert.equal(list.length, 6283);
const js = JSON.stringify(list);
console.log(
	list.length,
	digest(js),
	Math.max(...diffs),
	[0, 1, 2, 3, 4, 5].map((d) => diffs.filter((x) => x === d).length),
);
if (process.argv.includes("--write"))
	writeFileSync("src/phase-minutes.json", js + "\n");
else assert.equal(readFileSync("src/phase-minutes.json", "utf8").trim(), js);
