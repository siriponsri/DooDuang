import { expect, test } from "@playwright/test";
import { inspectText } from "./contrast";

for (const width of [320, 390, 1366, 1920])
	test("two choices, year reading and free replay " + width, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		let reads = 0;
		page.on("request", (r) => { if (r.url().endsWith("/api/read")) reads++; });
		await page.goto("/");
		await expect(page.locator(".hm-door")).toHaveCount(2);
		await expect(page.locator("input:visible,select:visible,textarea:visible")).toHaveCount(0);
		await inspectText(page, "home light");
		await page.locator(".theme").click();
		await inspectText(page, "home dark");
		await page.getByRole("button", { name: /ดวง 12 เดือน/ }).click();
		await page.locator("input[inputmode=numeric]").first().fill("12");
		await page.locator("#birth-month").selectOption("06");
		await page.locator("input[inputmode=numeric]").last().fill("2533");
		await page.locator("input[type=time]").fill("10:30");
		const response = page.waitForResponse((r) => r.url().endsWith("/api/read"));
		await page.getByRole("button", { name: "ดูดวง 12 เดือนข้างหน้า" }).click();
		const body = (await response).request().postData();
		expect(JSON.parse(body!).consent).toBe(false);
		expect(body).not.toMatch(/1990-06-12|2533|10:30|birth|name/i);
		await expect(page.locator(".yr-page h1")).toBeVisible();
		for (const selector of [".yr-chart", ".yr-readings", ".yr-band", ".yr-years"]) await expect(page.locator(selector)).toBeVisible();
		await expect(page.locator(".yr-years ol > li")).toHaveCount(12);
		await page.locator(".yr-source summary").click();
		await expect(page.locator(".yr-source")).toContainText("เลข 7 ตัว");
		await inspectText(page, "year result dark");
		await page.locator(".theme").click();
		await inspectText(page, "year result light");
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
		await page.getByRole("button", { name: "กลับหน้าแรก" }).first().click();
		await page.locator(".hm-again button").first().click();
		await expect(page.locator(".yr-page h1")).toBeVisible();
		expect(reads).toBe(1);
	});

test("type, security headers, reduced motion and keyboard navigation", async ({ page }) => {
	const errors: string[] = [];
	page.on("console", (msg) => { if (/content security policy|failed to decode|OTS parsing/i.test(msg.text())) errors.push(msg.text()); });
	await page.setViewportSize({ width: 390, height: 844 });
	const response = await page.goto("/");
	expect(response!.headers()["content-security-policy"]).toBeTruthy();
	await expect(page.locator(".hm-copy h1")).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	expect(await page.locator(".hm-copy h1").evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Sarabun");
	await expect(page.locator(".actor .look")).not.toHaveCSS("animation-name", "none");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(page.locator(".actor .look")).toHaveCSS("animation-name", "none");
	await page.locator("#help summary").focus();
	await page.keyboard.press("Enter");
	await expect(page.locator("#help")).toHaveAttribute("open", "");
	await expect(page.getByRole("button", { name: "ลบข้อมูลเกิดในเครื่อง" })).toBeVisible();
	expect(errors).toEqual([]);
});
