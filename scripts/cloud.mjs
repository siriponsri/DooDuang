// Admission is read only. Resource creation requires a separate explicit command.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const [env, action] = process.argv.slice(2);
assert(["staging", "prod"].includes(env));
const id = process.env.CLOUDFLARE_ACCOUNT_ID;
assert(id && /^[a-f0-9]{32}$/.test(id));
const name = "dooduang-" + env,
	file = "wrangler." + env + ".local.jsonc";
const cli = (...args) =>
	execFileSync(
		process.execPath,
		["node_modules/wrangler/bin/wrangler.js", ...args],
		{ stdio: ["ignore", "pipe", "ignore"], encoding: "utf8" },
	);
const user = JSON.parse(cli("whoami", "--json"));
assert(
	createHash("sha256")
		.update(id + "|" + user.email?.toLowerCase())
		.digest("hex") ===
		"6d40be5627eaaf9ecbab143004449f9b1377a7e988ac25c83e09aef789e7def7" &&
		user.accounts.some(
			(a) =>
				a.id === id &&
				a.name.toLowerCase().startsWith(user.email.toLowerCase()),
		),
);
const { token } = JSON.parse(cli("auth", "token", "--json"));
async function get(path) {
	const r = await fetch(
		"https://api.cloudflare.com/client/v4/accounts/" + id + "/" + path,
		{ headers: { Authorization: "Bearer " + token }, redirect: "error" },
	);
	assert(r.ok, path + " HTTP " + r.status);
	const x = await r.json();
	assert(x.success);
	if (x.result_info?.total_count)
		assert.equal(x.result_info.total_count, x.result.length);
	return x.result;
}
const [subscriptions, scripts, dbs, kv, domain] = await Promise.all(
	[
		"subscriptions",
		"workers/scripts",
		"d1/database",
		"storage/kv/namespaces",
		"workers/subdomain",
	].map(get),
);
assert(
	subscriptions.every((x) => x.rate_plan?.id === "teams_free" && x.price === 0),
	"Check plan before continuing",
);
assert(domain.subdomain && /^[a-z0-9-]+$/.test(domain.subdomain));
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
	encoding: "utf8",
}).trim();
const worker = scripts.find((x) => x.id === name),
	db = dbs.find((x) => x.name === name);
console.log(
	"Free default, no paid subscriptions. Account suffix",
	id.slice(-6),
	"Workers",
	scripts.length,
	"D1",
	dbs.length,
	"KV",
	kv.length,
	"target exists:",
	!!worker,
	!!db,
);
if (action === "check") process.exit(0);
if (action === "init") {
	assert(!worker && !db && !existsSync(file) && dbs.length < 10);
	const result = cli(
		"d1",
		"create",
		name,
		"--location",
		"apac",
		"--update-config=false",
	);
	const record = (await get("d1/database")).find((x) => x.name === name);
	assert(record && result.includes(record.uuid));
	const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
	Object.assign(config, {
		account_id: id,
		name,
		workers_dev: true,
		preview_urls: false,
		d1_databases: [
			{ binding: "DB", database_name: name, database_id: record.uuid },
		],
		vars: { RELEASE: sha },
		ai: { binding: "AI" },
	});
	writeFileSync(file, JSON.stringify(config, null, 2), { flag: "wx" });
	console.log("Created dedicated database and isolated config", name);
} else {
	assert(db && existsSync(file));
	const config = JSON.parse(readFileSync(file));
	assert(
		config.account_id === id &&
			config.name === name &&
			config.d1_databases.length === 1 &&
			config.d1_databases[0].database_id === db.uuid,
	);
	if (action === "pin" || action === "deploy") {
		const clean = () => {
			assert.equal(
				execFileSync(
					"git",
					["status", "--porcelain", "--untracked-files=normal"],
					{ encoding: "utf8" },
				).trim(),
				"",
				"Commit all release inputs before deploying",
			);
			assert.equal(
				execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
				sha,
			);
		};
		clean();
		assert(config.vars && typeof config.vars.RELEASE === "string");
		if (action === "deploy") {
			assert.equal(config.vars.RELEASE, sha);
			assert(worker && config.d1_databases[0].binding === "DB");
			for (const entry of [
				"scripts/prepare.mjs",
				"node_modules/typescript/bin/tsc",
				"node_modules/vite/bin/vite.js",
			]) {
				const args = entry.endsWith("tsc")
					? ["--noEmit"]
					: entry.endsWith("vite.js")
						? ["build"]
						: [];
				execFileSync(process.execPath, [entry, ...args], { stdio: "pipe" });
			}
			clean();
			const response = cli("deploy", "--config", file, "--keep-vars");
			const version = response.match(/Current Version ID:\s*([0-9a-f-]{36})/i);
			assert(version);
			console.log(name, sha, version[1]);
			process.exit(0);
		}
		config.vars.RELEASE = sha;
		writeFileSync(file, JSON.stringify(config, null, 2));
	} else if (action === "verify") {
		assert(worker);
		const crons = await get("workers/scripts/" + name + "/schedules");
		assert(JSON.stringify(crons).includes("*/10 * * * *"));
		const url = "https://" + name + "." + domain.subdomain + ".workers.dev";
		const r = await fetch(url + "/api/health");
		const receipt = await r.json();
		assert(receipt.ok && receipt.revision === config.vars.RELEASE);
		console.log("PASS cron, HTTPS, health", url, receipt.revision);
	} else throw Error("Unknown action");
}
