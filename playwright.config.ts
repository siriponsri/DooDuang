import { defineConfig } from "@playwright/test";
const fixture = process.env.DD_TEST_STORE;
if (
	fixture &&
	(!/^qa-[a-z0-9-]{1,50}$/.test(fixture) ||
		process.env.DD_QA_URL ||
		process.env.DD_LOCAL_URL)
)
	throw Error("Use an isolated local fixture without URL overrides");
export default defineConfig({
	webServer: fixture
		? {
				command: `node node_modules/wrangler/bin/wrangler.js dev --local --ip 127.0.0.1 --port 18763 --inspector-port 19763 --persist-to .local/${fixture} --show-interactive-dev-session=false`,
				url: "http://127.0.0.1:18763/api/health",
				reuseExistingServer: false,
				timeout: 60000,
			}
		: undefined,
	testDir: "./e2e",
	workers: 1,
	timeout: process.env.DD_QA_URL ? 180000 : 75000,
	expect: { timeout: process.env.DD_QA_URL ? 20000 : 5000 },
	reporter: "line",
	use: {
		actionTimeout: process.env.DD_QA_URL ? 22000 : 9000,
		baseURL:
			process.env.DD_QA_URL ||
			process.env.DD_LOCAL_URL ||
			"http://127.0.0.1:18763",
		trace: "off",
		video: "off",
		screenshot: "off",
	},
});
