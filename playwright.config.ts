import { defineConfig } from "@playwright/test";
export default defineConfig({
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
