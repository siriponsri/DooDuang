import { createHash, randomBytes, pbkdf2Sync } from "node:crypto";
import {
	readFileSync,
	writeFileSync,
	mkdirSync,
	existsSync,
	unlinkSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
const local = process.argv[2] === "local";
// A named local-only fixture lets repeated suites start from an empty D1
// without changing or deleting the normal development database.
const fixture = process.argv[3];
if (fixture !== undefined && (!local || !/^qa-[a-z0-9-]{1,50}$/.test(fixture)))
	throw Error("Invalid local fixture");
const config = process.argv[2];
if (
	!local &&
	!["wrangler.staging.local.jsonc", "wrangler.prod.local.jsonc"].includes(
		config,
	)
)
	throw Error("Select target");
const random = () => randomBytes(32).toString("hex");
mkdirSync(".local", { recursive: true });
const tmp = ".local/setup-" + random() + ".sql";
if (local && !existsSync(".dev.vars"))
	writeFileSync(".dev.vars", "SESSION_SECRET=" + random() + "\n");
const file = ".local/qa.json";
const { email, password } = local
	? existsSync(file)
		? JSON.parse(readFileSync(file))
		: { email: "qa@example.test", password: random() }
	: JSON.parse(readFileSync(0, "utf8"));
if (
	!/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]+$/.test(email) ||
	password.length < 14 ||
	password.length > 180
)
	throw Error("Invalid administrator input");
if (local && !existsSync(file))
	writeFileSync(file, JSON.stringify({ email, password }), { mode: 0o600 });
const salt = random(),
	proof = pbkdf2Sync(password, salt, 600000, 32, "sha256").toString("hex"),
	verifier =
		"v1:" +
		createHash("sha256")
			.update("DD1:" + salt + ":" + proof)
			.digest("hex");
writeFileSync(
	tmp,
	"INSERT INTO admin_users(email,salt,verifier) SELECT '" +
		email +
		"','" +
		salt +
		"','" +
		verifier +
		"' WHERE NOT EXISTS(SELECT 1 FROM admin_users);" +
		(local
			? "UPDATE admin_users SET salt='" +
				salt +
				"',verifier='" +
				verifier +
				"' WHERE email='qa@example.test' AND verifier NOT LIKE 'v1:%';"
			: ""),
	{ mode: 0o600 },
);
try {
	execFileSync(
		process.execPath,
		[
			"node_modules/wrangler/bin/wrangler.js",
			"d1",
			"execute",
			"DB",
			...(local ? ["--local"] : ["--remote", "--config", config]),
			...(fixture ? ["--persist-to", ".local/" + fixture] : []),
			"--file",
			tmp,
		],
		{ stdio: "ignore" },
	);
	console.log("Initialization query executed. Verify login separately.");
} finally {
	unlinkSync(tmp);
}
