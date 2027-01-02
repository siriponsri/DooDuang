import { chromium } from "@playwright/test";
const base = process.env.DD_QA_URL || "http://127.0.0.1:18763";
const browser = await chromium.launch();
try {
	for (const width of [390, 320, 1366, 1920]) {
		const p = await browser.newPage({
			viewport: { width, height: width > 600 ? 960 : 844 },
			reducedMotion: width === 320 ? "reduce" : "no-preference",
		});
		p.on("pageerror", (e) => console.log("error", e.message.slice(0, 180)));
		await p.goto(base);
		await p.waitForTimeout(650);
		const shot = async (name) => {
			await p.evaluate(() => document.fonts.ready);
			await p.screenshot({
				path: ".local/" + name + width + ".png",
				fullPage: true,
			});
			console.log(
				name,
				width,
				await p.evaluate(() => document.documentElement.scrollWidth),
			);
		};
		await shot("home");
		await p.getByLabel("ใช้พื้นมืด").click();
		await shot("dark");
		await p.getByText("ภาพรวม", { exact: false }).first().click();
		await p.getByText("เริ่มอ่านภาพรวม", { exact: false }).click();
		await p.waitForTimeout(700);
		await shot("form");
		if ((await p.locator("input[inputmode=numeric]").count()) === 2) {
			for (const [i, s] of ["15", "05", "2533"].entries())
				if (i === 1) await p.getByLabel("เดือน", { exact: true }).selectOption(s.padStart(2, "0")); else await p.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(s);
			await p.getByText("ยืนยันและดูคำอ่าน").click();
			await p.waitForTimeout(1500);
			await shot("result");
			console.log((await p.locator("body").innerText()).slice(0, 350));
		}
		await p.close();
	}
} finally {
	await browser.close();
}
