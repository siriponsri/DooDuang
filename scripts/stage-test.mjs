import { stageAI } from "./stage-ai.mjs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const config = "wrangler.staging.local.jsonc";
const cf = JSON.parse(readFileSync(config));
assert(
	cf.name === "dooduang-staging" &&
		cf.account_id === process.env.CLOUDFLARE_ACCOUNT_ID &&
		cf.d1_databases[0].database_name === cf.name,
);
const url = process.env.DD_QA_URL;
assert(/^https:\/\/dooduang-staging\.[a-z0-9-]+\.workers\.dev$/.test(url));
const cli = "node_modules/wrangler/bin/wrangler.js";
const { token } = JSON.parse(
	execFileSync(process.execPath, [cli, "auth", "token", "--json"], {
		stdio: ["ignore", "pipe", "ignore"],
	}),
);
const r = await fetch(
	"https://api.cloudflare.com/client/v4/accounts/" +
		cf.account_id +
		"/workers/subdomain",
	{ headers: { Authorization: "Bearer " + token }, redirect: "error" },
);
assert.equal(
	url,
	"https://dooduang-staging." +
		(await r.json()).result.subdomain +
		".workers.dev",
);
const email = "qa-" + randomBytes(12).toString("hex") + "@example.test";
const qa = JSON.stringify({ email, password: randomBytes(32).toString("hex") });
try {
	execFileSync(process.execPath, ["scripts/admin.mjs", config], {
		input: qa,
		stdio: ["pipe", "ignore", "ignore"],
	});
	execFileSync(
		process.execPath,
		[
			"node_modules/@playwright/test/cli.js",
			"test",
			...(process.env.DD_STAGE_ADMIN_ONLY === "1"
				? ["e2e/flows.spec.ts", "--grep", "^.*admin login, reorder"]
				: []),
		],
		{ env: { ...process.env, DD_STAGE_SYNTHETIC: qa }, stdio: "inherit" },
	);
	if (process.env.DD_PROBE_AI === "1") await stageAI(url, JSON.parse(qa));
} finally {
	execFileSync(
		process.execPath,
		[
			cli,
			"d1",
			"execute",
			"DB",
			"--config",
			config,
			"--remote",
			"--command",
			"DELETE FROM admin_sessions WHERE email='" +
				email +
				"'; DELETE FROM admin_users WHERE email='" +
				email +
				"';",
		],
		{ stdio: "ignore" },
	);
	console.log("Removed this synthetic staging login");
}
