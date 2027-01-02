import { readFileSync, existsSync } from "node:fs";
import { receipt } from "./interpretations.mjs";
import { readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const manifest = JSON.parse(readFileSync("package-lock.json"));
function hash(file) {
	const data = readFileSync(file);
	return createHash("sha256")
		.update(
			file.endsWith(".txt")
				? data.toString("utf8").replace(/\r\n/g, "\n")
				: data,
		)
		.digest("hex");
}
const packages = Object.entries(manifest.packages)
	.filter(([dir, p]) => dir && !p.dev)
	.map(([dir, p]) => {
		const f = ["node_modules/brotli", "node_modules/dfa"].includes(dir)
			? "docs/implementation/PDF-DEPENDENCIES.txt"
			: [
					"LICENSE",
					"LICENSE.md",
					"LICENSE.txt",
					"OFL.txt",
					"LICENSE.MD",
					"astronomy.js",
				]
					.map((x) => dir + "/" + x)
					.find(existsSync);
		if (
			!f ||
			!["MIT", "OFL-1.1", "ISC", "Apache-2.0", "BSD-3-Clause"].includes(
				p.license,
			)
		)
			throw Error(dir + " verify " + p.license);
		return {
			package: dir.slice(13),
			version: p.version,
			license: p.license,
			archive: p.integrity,
			notice: hash(f),
		};
	});
const original = [
	"src/search.ts",
	"src/CardTable.tsx",
	"src/Emblem.tsx",
	"src/spread.ts",
	"src/thaiVoice.ts",
	"src/DeepReading.tsx",
	"src/Notebook.tsx",
	"src/savedText.ts",
	"src/ruleBook.ts",
	"src/RuleFiles.tsx",
	...readdirSync("src/interpretations")
		.filter((f) => f.endsWith(".ts"))
		.sort()
		.map((f) => "src/interpretations/" + f),
	"src/predictions.ts",
	...readdirSync("src/predictions")
		.sort()
		.map((f) => "src/predictions/" + f),
	"src/Almanac.tsx",
	"src/almanacKnowledge.ts",
	"src/historical.ts",
	"src/synthesis.ts",
	"src/phase-minutes.json",
	"src/Dao.tsx",
	"src/Firmament.tsx",
	"src/reportPdf.ts",
	"src/Seal.tsx",

	"src/Story.tsx",
	"src/reading.tsx",
	"src/reflections.ts",
	"src/editorial.ts",
	"src/thaiNotes.ts",
	"src/thaiFocus.ts",
	"src/composer.ts",
	"src/workshop.ts",
	"src/engines.ts",
	"src/cards.ts",
	"src/catalog.ts",
	"public/method.html",
].map((file) => ({
	file,
	sha256: createHash("sha256")
		.update(readFileSync(file, "utf8").replace(/\r\n/g, "\n"))
		.digest("hex"),
}));
const { decks } = await import("../src/cards.ts");
const { sources, rules, editorial, contentEdition } = await import(
	"../src/catalog.ts"
);
const { readings } = await import("../src/editorial.ts");
const { historical } = await import("../src/historical.ts");
const articles = Object.entries(readings).flatMap(([topic, rows]) =>
	rows.map((row, i) => ({
		id: topic + "." + (i === rows.length - 1 ? "general" : i),
		source: "DD-ORIGINAL",
		sha256: createHash("sha256").update(JSON.stringify(row)).digest("hex"),
	})),
);
if (articles.length !== 23) throw Error("Missing editorial text");
const inventory = Object.entries(decks).flatMap(([deck, cards]) =>
	cards.map((card, i) => ({
		id: card.id,
		position: i + 1,
		roster: sources[deck]?.[0] ?? "DD-ORIGINAL",
		writing: "DD-ORIGINAL/" + editorial[deck][0],
		sha256: createHash("sha256").update(JSON.stringify(card)).digest("hex"),
	})),
);
if (new Set(inventory.map((c) => c.id)).size !== 138)
	throw Error("Card inventory");
const methods = Object.entries(rules).flatMap(([key, ids]) =>
	ids.map((id) => ({
		id,
		source: sources[key][0],
		scope: sources[key][5],
		rights: sources[key][6],
	})),
);
console.log(
	JSON.stringify(
		{
			contentEdition,
			packages,
			original,
			methods,
			editorial,
			inventory,
			articles,
			historical: historical.map(
				({ id, page, scan, paragraph, name, sign }) => ({
					id,
					page,
					scan,
					paragraph,
					name,
					sign,
					source: sources.book[0],
					rule: rules.book[0],
					application: editorial.history[0],
				}),
			),
			interpretations: receipt(),
			reportFonts: [
				"THSarabunNew.ttf",
				"THSarabunNew-Bold.ttf",
				"COPYING.txt",
				"LICENSE.txt",
			].map((name) => ({
				name,
				sha256: hash("public/fonts/" + name),
				license: "GPL-2.0-or-later with font exception",
			})),
		},
		null,
		2,
	),
);
