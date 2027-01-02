import { test, expect } from "@playwright/test";
for (const width of [390, 1366]) for (const overview of [false, true]) {
	test(`continuity ${width} ${overview ? "birth" : "cards"}`, async ({ page }) => {
		await page.setViewportSize({ width, height: 820 });
		let calls = 0;
		page.on("request", (r) => { if (r.url().endsWith("/api/read")) calls++; });
		await page.goto("/");
		const cards = page.getByRole("button", { name: /เปิดไพ่สามใบ/ });
		await cards.click();
		await expect(page).toHaveURL(/view=cards/);
		await page.goBack();
		await expect(cards).toBeVisible();
		await page.getByRole("button", { name: overview ? /ดวง 12 เดือน/ : /เปิดไพ่สามใบ/ }).click();
		if (overview) {
			for (const [i, value] of ["1", "2", "2533"].entries()) if (i === 1) await page.locator("#birth-month").selectOption(value.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(value);
			const day = page.locator("input[inputmode=numeric]").first();
			await day.fill("1");
			await day.press("Enter");
		} else {
			await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
			await page.getByRole("button", { name: "เปิดไพ่ทั้งสามใบ" }).click();
		}
		await expect(page).toHaveURL(/view=result/);
		const title = await page.locator("main h1").first().textContent();
		await page.reload();
		await expect(page.locator("main h1").first()).toHaveText(title!);
		expect(calls).toBe(1);
		await page.goBack();
		await expect(cards).toBeVisible();
		await page.goForward();
		await expect(page.locator("main h1").first()).toHaveText(title!);
		const anchor = page.locator('main a[href^="#"]').first();
		if (await anchor.count()) { await anchor.click(); await expect(page).toHaveURL(/view=result/); }
		await page.getByRole("button", { name: "กลับหน้าแรก" }).first().click();
		await expect(cards).toBeVisible();
		await page.getByRole("button", { name: "ใช้พื้นมืด" }).click();
		await page.reload();
		await expect(page.getByRole("button", { name: "ใช้พื้นสว่าง" })).toBeVisible();
		await page.evaluate(() => localStorage.setItem("dd.notebook.1.old", "{}"));
		await page.locator("#help summary").click();
		await page.getByRole("button", { name: "ลบข้อมูลเกิดในเครื่อง" }).click();
		await page.reload();
		expect(await page.evaluate(() => sessionStorage.getItem("dooduang.readings"))).toBeNull();
		expect(await page.evaluate(() => Object.keys(localStorage).filter((x) => x === "profile" || x.startsWith("dd.notebook")))).toEqual([]);
	});
}

test("a response after Back stays on the shelf", async ({ page }) => {
	let release!: () => void;
	const gate = new Promise<void>((resolve) => { release = resolve; });
	let signal!: () => void;
	const held = new Promise<void>((resolve) => { signal = resolve; });
	await page.route("**/api/read", async (route) => {
		const response = await route.fetch();
		signal();
		await gate;
		await route.fulfill({ response });
	});
	await page.goto("/");
	await page.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
	await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
	await page.getByRole("button", { name: "เปิดไพ่ทั้งสามใบ" }).click();
	await held;
	await page.goBack();
	await expect(page.getByRole("button", { name: /เปิดไพ่สามใบ/ })).toBeVisible();
	release();
	await expect(page.locator(".hm-again button").first()).toBeVisible();
	await expect(page).toHaveURL(/\/$/);
});
