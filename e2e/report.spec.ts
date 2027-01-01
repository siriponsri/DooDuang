import { test, expect } from "@playwright/test";
import { inspectText } from "./contrast";

for (const width of [320, 390, 1366, 1920])
	test(
		"two taps, no form, report controls and free replay " + width,
		async ({ page }) => {
			if (process.env.DD_QA_URL && width !== 390) test.skip();
			await page.setViewportSize({ width, height: width < 500 ? 844 : 920 });
			await page.emulateMedia({ reducedMotion: "reduce" });
			let reads = 0;
			page.on("request", (req) => {
				if (req.url().endsWith("/api/read")) reads++;
			});
			await page.goto("/");
			const btn = (name: RegExp | string) =>
				page.getByRole("button", { name, exact: typeof name === "string" });
			await expect(btn(/เปิดรายงาน/)).toBeEnabled();
			await expect(
				page.locator("input:visible,select:visible,textarea:visible"),
			).toHaveCount(0);
			await btn("งาน").click();
			await page.screenshot({ path: ".local/hero-" + width + ".png" });
			await btn(/เปิดรายงาน/).click();
			await expect(page.getByText(/วันนี้เหลือ 4/)).toBeVisible();
			await expect(page.locator(".chapter button")).toHaveCount(3);
			await btn(/^ตอนนี้ /).click();
			await expect(btn(/^ตอนนี้ /)).toHaveAttribute("aria-pressed", "true");
			await btn(/^ทางเลือก /).click();
			const deep = page.locator("#situations");
			await deep.getByLabel("เรื่องที่สนใจ").selectOption("work.0");
			await expect(deep.getByLabel("ตอนนี้เป็นอย่างไร")).toHaveValue("-1");
			await expect(deep.getByText("ดูตัวอย่างและคำถามประกอบ")).toHaveCount(0);
			await deep.getByLabel("ตอนนี้เป็นอย่างไร").selectOption("3");
			await deep.getByLabel("มุมที่อยากอ่าน").selectOption("7");
			await expect(deep.getByText(/ควรเทียบหน้าที่จริง/)).toBeVisible();
			await expect(deep.getByText(/ถ้ามีกำหนดให้ตอบรับ/)).not.toBeVisible();
			await deep.getByText("ดูตัวอย่างและคำถามประกอบ").click();
			await expect(deep).toContainText("ถ้ามีกำหนดให้ตอบรับ");
			await expect(deep).toContainText("ขอให้อีกฝ่ายยืนยัน");
			await expect(deep).toContainText("deep.work.0.7.3");
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
			).toBe(width);
			await deep.screenshot({ path: ".local/k5-deep-" + width + ".png" });
			await btn("เปิดเลขเล่นสนุก").click();
			await expect(btn("กลับไปดูสีวันนี้")).toBeVisible();
			await page.evaluate(() => window.scrollTo(0, 0));
			await inspectText(page, "report light");
			await page.screenshot({ path: ".local/report-" + width + ".png" });
			await page.locator(".theme").click();
			await inspectText(page, "report dark");
			await btn("กลับหน้าแรก").first().click();
			await btn("ดูรายงานตัวอย่าง").click();
			await btn("อ่านตอนนี้").click();
			await expect(page.getByText("อีกมุมที่น่าคิด")).toBeVisible();
			await btn(/อ่านอีกครั้ง งาน/).click();
			await expect(page.locator(".chapter button")).toHaveCount(3);
			await expect(deep.getByLabel("ตอนนี้เป็นอย่างไร")).toHaveValue("3");
			expect(reads).toBe(1);
			await btn("กลับหน้าแรก").first().click();
			await btn(/^ภาพรวม/).click();
			await expect(btn(/เริ่มอ่านภาพรวม/)).toBeEnabled();
		},
	);
test("type, motion and menu keyboard navigation", async ({ page }) => {
	test.skip(!!process.env.DD_QA_URL);
	const errors: string[] = [];
	page.on("console", (msg) => {
		if (
			/content security policy|failed to decode|OTS parsing/i.test(msg.text())
		)
			errors.push(msg.text());
	});
	await page.setViewportSize({ width: 1366, height: 768 });
	await page.goto("/");
	await expect(page.locator(".hero h1")).toBeVisible();
	const types = await page.evaluate(async () => {
		await document.fonts.ready;
		return Array.from(document.fonts)
			.filter((f) => f.status === "loaded")
			.map((f) => f.family)
			.join(" ");
	});
	expect(types).toContain("Trirong");
	expect(types).toContain("IBM Plex Sans Thai");
	await page.getByRole("button", { name: "งาน", exact: true }).click();
	await expect(page.locator(".actor .look")).toHaveCSS(
		"animation-name",
		"notice",
	);
	await page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
				.map((a) => a.finished.catch(() => {})),
		),
	);
	await page.screenshot({ path: ".local/home-motion.png" });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(page.locator(".actor .look")).toHaveCSS(
		"animation-name",
		"none",
	);
	const menu = page.getByRole("button", { name: "เปิดเมนู" });
	await menu.click();
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.screenshot({ path: ".local/menu-390.png" });
	await page.keyboard.press("Escape");
	await expect(menu).toBeFocused();
	await page.keyboard.press("Enter");
	await page.getByRole("button", { name: "คู่มือดูดวง" }).click();
	await expect(page.locator("#help")).toBeFocused();
	await expect(page.locator("#help")).toBeInViewport();
	expect(errors).toEqual([]);
});
test("overview with birth date only and five cards exports without a second reservation", async ({
	page,
}) => {
	test.skip(!!process.env.DD_QA_URL);
	let reads = 0;
	page.on("request", (req) => {
		if (req.url().endsWith("/api/read")) reads++;
	});
	await page.goto("/");
	await page.getByRole("button", { name: /^ภาพรวม/ }).click();
	await page.getByText("เริ่มอ่านภาพรวม").click();
	for (const [i, v] of ["1", "2", "2533"].entries())
		await page.locator("input[inputmode=numeric]").nth(i).fill(v);
	await page.getByText("เลือกสำรับและจำนวนไพ่เอง").click();
	await page.getByLabel("จำนวนไพ่").selectOption("5");
	await page.getByRole("button", { name: "ยืนยันและดูคำอ่าน" }).click();
	await page
		.locator("#situations")
		.getByLabel("เรื่องที่สนใจ")
		.selectOption("love.4");
	await page
		.locator("#situations")
		.getByLabel("ตอนนี้เป็นอย่างไร")
		.selectOption("1");
	const pdf = page.waitForEvent("download");
	await page.getByRole("button", { name: "ดาวน์โหลด PDF" }).click();
	await (await pdf).saveAs(".local/overview-minimal.pdf");
	expect(reads).toBe(1);
});
