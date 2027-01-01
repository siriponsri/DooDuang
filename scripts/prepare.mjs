import { readFileSync, writeFileSync, existsSync } from "node:fs";
const lock = JSON.parse(readFileSync("package-lock.json"));
let notices =
	"DooDuang. Original illustrations and reflections, 2026.\nAdapted provincial seat and timezone data by Kongesque from GeoNames https://www.geonames.org/ under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n";
for (const [dir, pkg] of Object.entries(lock.packages)) {
	if (!dir || pkg.dev) continue;
	notices +=
		"\n" + dir.slice(13) + " " + pkg.version + " " + pkg.license + "\n";
	const file = [
		"LICENSE",
		"LICENSE.md",
		"LICENSE.txt",
		"OFL.txt",
		"LICENSE.txt.md",
		"LICENSE.MD",
	]
		.map((f) => dir + "/" + f)
		.find(existsSync);
	if (["node_modules/brotli", "node_modules/dfa"].includes(dir))
		notices += "See PDF dependency notices below.\n";
	else if (file) notices += readFileSync(file, "utf8");
	else if (dir.endsWith("astronomy-engine"))
		notices += readFileSync(dir + "/astronomy.js", "utf8").split("*/")[0];
	else console.log("Check notice for", dir);
}
notices +=
	"\nThai calendar reference, pythaidate f526c4d9d9ee2a854bf790aaf6d6ee6db90f3f25\n" +
	readFileSync("docs/implementation/pythaidate-LICENSE.txt", "utf8");
notices +=
	"\n" +
	readFileSync("docs/implementation/PDF-DEPENDENCIES.txt", "utf8") +
	"\n" +
	readFileSync("public/fonts/LICENSE.txt", "utf8") +
	"\nFull font license at /fonts/COPYING.txt\n";
writeFileSync("public/notices.txt", notices);
