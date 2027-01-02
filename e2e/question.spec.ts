import { expect, test } from "@playwright/test";
import { inspectText } from "./contrast";

for (const width of [320, 390, 1366])
	test("three card reading and keyboard " + width, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		await page.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
		await expect(page.locator('.in-topics input[type="radio"]')).toHaveCount(5);
		await expect(page.locator(".ct-card")).toHaveCount(78);
		await page.getByRole("button", { name: "กางทุกใบ" }).click();
		await expect(page.locator(".ct-open .ct-card")).toHaveCount(78);
		await page.getByRole("button", { name: "เรียงเป็นแถว" }).click();
		await page.getByRole("button", { name: "สับไพ่" }).click();
		const cards = page.locator(".ct-card");
		await cards.first().press("End");
		await expect(cards.last()).toBeFocused();
		await page.keyboard.press("Enter");
		await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
		const response = page.waitForResponse((r) => r.url().endsWith("/api/read"));
		await page.getByRole("button", { name: "เปิดไพ่ทั้งสามใบ" }).click();
		const res = await response;
		const body = res.request().postDataJSON();
		expect(body.picks).toHaveLength(3);
		expect(new Set(body.picks).size).toBe(3);
		expect(body.consent).toBe(false);
		const result = await res.json();
		expect(result.cards).toHaveLength(3);
		const parts = page.locator(".tr-line > li");
		await expect(parts).toHaveCount(3);
		for (const part of await parts.all()) {
			await expect(part.locator(".tr-when b")).not.toBeEmpty();
			await expect(part.locator("h2")).not.toBeEmpty();
			await expect(part.locator(".tr-text")).not.toBeEmpty();
			await expect(part).toContainText("ระวัง");
			await expect(part).toContainText("ควรทำ");
		}
		await page.locator(".tr-source summary").click();
		await expect(page.locator(".tr-source a")).toBeVisible();
		const replay = await page.request.post("/api/read", { headers: { origin: new URL(page.url()).origin }, data: body });
		expect(await replay.json()).toEqual(result);
		expect((await (await page.request.get("/api/today")).json()).used).toBe(1);
		await inspectText(page, "card result");
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	});
