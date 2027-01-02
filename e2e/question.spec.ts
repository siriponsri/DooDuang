import { expect, test } from "@playwright/test";
import { askTopics } from "../src/catalog";
import { predict } from "../src/predictions";
import { inspectText } from "./contrast";

for (const [width, topic] of [
	[320, "love"],
	[390, "money"],
	[1366, "work"],
] as const)
	test("three card reading and keyboard " + width, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		await page.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
		await expect(page.locator('.in-topics input[type="radio"]')).toHaveCount(5);
		await page.locator(".in-topics label", { hasText: askTopics[topic] }).click();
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
		expect(body.topic).toBe(topic);
		const result = await res.json();
		expect(result.cards).toHaveLength(3);
		const parts = page.locator(".tr-line > li");
		await expect(parts).toHaveCount(3);
		for (const [i, part] of (await parts.all()).entries()) {
			const { id, reversed } = result.cards[i];
			const expected = predict(id, !!reversed, topic, i, body.day);
			await expect(part.locator(".tr-text")).toHaveText(expected.text);
			await expect(part.locator("dd")).toHaveText([expected.watch, expected.act]);
			await expect(part.locator(".tr-when b")).not.toBeEmpty();
			await expect(part.locator("h2")).not.toBeEmpty();
			await expect(part).toContainText("ระวัง");
			await expect(part).toContainText("ควรทำ");
		}
		await page.locator(".tr-source summary").click();
		await expect(page.locator(".tr-source a")).toBeVisible();
		const replay = await page.request.post("/api/read", { headers: { origin: new URL(page.url()).origin }, data: body });
		expect(await replay.json()).toEqual(result);
		await inspectText(page, "card result");
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	});

test("repeat readings stay open and the page suggests when to stop", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
	const advice = page.locator(".in-go p");
	await page.locator(".in-topics label", { hasText: askTopics.work }).click();
	await expect(advice).toHaveText("ไม่ควรดูเรื่องเดิมเกินวันละ 3 ครั้ง");
	await page.locator(".in-topics label", { hasText: askTopics.today }).click();
	await expect(advice).toHaveText("ไม่ควรดูภาพรวมเกินวันละ 1 ครั้ง");
	for (const seen of [1, 2]) {
		await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
		await page.getByRole("button", { name: "เปิดไพ่ทั้งสามใบ" }).click();
		await page.getByRole("button", { name: "เปิดไพ่เรื่องต่อไป" }).click();
		await expect(advice).toContainText("วันนี้ดูภาพรวมไปแล้ว " + seen + " ครั้ง");
	}
	await inspectText(page, "advice");
	await page.screenshot({ path: ".local/level4/advice-320.png", fullPage: true });
});
