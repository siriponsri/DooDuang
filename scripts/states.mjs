import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
	for (const width of [320, 390, 1366, 1920]) {
		const page = await browser.newPage({
			viewport: { width, height: width < 500 ? 800 : 960 },
			reducedMotion: width === 320 ? "reduce" : "no-preference",
		});
		const shot = async (state) => {
			await page.evaluate(() => document.fonts.ready);
			assert.equal(
				await page.evaluate(() => document.documentElement.scrollWidth),
				width,
			);
			await page.screenshot({ path: ".local/" + state + width + ".png" });
		};
		let release;
		const hold = new Promise((resolve) => {
			release = resolve;
		});
		await page.route(
			"**/api/today",
			async (r) => {
				await hold;
				await r.abort();
			},
			{ times: 1 },
		);
		await page.goto("http://127.0.0.1:18763/");
		const start = page.getByText("เริ่มตั้งคำถาม");
		await start.waitFor();
		assert(await start.isDisabled());
		await shot("loading");
		release();
		const retry = page.getByText("โหลดสิทธิ์ไม่ได้ โปรดลองใหม่");
		await retry.waitFor();
		await shot("error");
		await retry.click();
		await start.click();
		await page.getByLabel("จดคำถาม").fill("ทายหวย");
		await page.getByText("ยืนยันและดูคำอ่าน").click();
		await page.getByRole("alert").waitFor();
		await shot("guard");
		console.log(
			"PASS loading, failed network, recovery, neutral guard, width",
			width,
		);
		await page.close();
	}
} finally {
	await browser.close();
}
