import { test, expect } from "@playwright/test";
import { inspectText } from "./contrast";

test("optional local text edition survives reload and deletes without calling read again", async ({
	page,
}) => {
	test.skip(!!process.env.DD_QA_URL);
	await page.setViewportSize({ width: 320, height: 840 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	let reads = 0;
	page.on("request", (r) => {
		if (r.url().endsWith("/api/read")) reads++;
	});
	const stored = () =>
		page.evaluate(() =>
			Object.entries(localStorage).filter(([key]) =>
				key.startsWith("dd.notebook."),
			),
		);
	const button = (name: RegExp | string) =>
		page.getByRole("button", { name, exact: typeof name === "string" });
	await page.goto("/");

	await page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }).click();
	await page.locator("textarea").fill("ย้ายงานดีไหม");
	await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
	await page.getByRole("button", { name: "เปิดไพ่ทั้งสี่ใบ" }).click();
	await page.locator(".deeper > summary").click();
	await expect(page.getByText(/วันนี้เหลือ 4/)).toBeVisible();
	if (!(await page.locator(".deeper").evaluate((e) => e.hasAttribute("open"))))
		await page.locator(".deeper > summary").click();
	const section = page.locator("#situations");
	await section.getByLabel("เรื่องที่สนใจ").selectOption("work.0");
	await section.getByLabel("ตอนนี้เป็นอย่างไร").selectOption("3");
	await section.getByLabel("มุมที่อยากอ่าน").selectOption("7");
	await page.getByText("เก็บคำอ่านไว้ดูภายหลัง").click();
	await expect(page.getByText(/สำเนาจะมีผลที่คำนวณจากวันเกิด/)).toBeVisible();
	expect(await stored()).toEqual([]);
	await button("บันทึกในเครื่องนี้").click();
	await expect(button("บันทึกในเครื่องนี้")).toBeDisabled();
	const entries = await stored();
	expect(entries).toHaveLength(1);
	const snapshot = JSON.parse(entries[0][1]);
	expect(snapshot.passages.at(-1).references).toMatchObject([
		{
			system_id: "symbols",
			source_id: "TH-WEEK",
			school_id: "weekday",
			rule_id: "weekday.seven-colours",
			content_version: expect.any(String),
		},
		{
			system_id: "symbols",
			source_id: "DD-ORIGINAL",
			school_id: "creative",
			rule_id: "digit.date-fold31",
			content_version: expect.any(String),
		},
	]);
	for (const passage of snapshot.passages)
		for (const item of passage.references)
			expect(Object.keys(item).sort()).toEqual([
				"content_version",
				"id",
				"rule_id",
				"school_id",
				"source_id",
				"system_id",
			]);
	expect(entries[0][1]).not.toMatch(
		/binding|profile|question|consent|nonce|birth|chart|swatches/,
	);
	await page.reload();
	await page.locator(".notebook > details > summary").click();
	await page.locator(".notebook button[aria-expanded]").click();
	await expect(page.locator(".notebook article")).toContainText(
		"ควรเทียบหน้าที่จริง",
	);
	await expect(page.locator(".notebook article")).toContainText(
		"deep.work.0.7.3",
	);
	await expect(page.locator(".notebook article h4")).toHaveCount(7);
	await inspectText(page, "saved");
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		320,
	);
	await page
		.locator(".notebook")
		.screenshot({ path: ".local/level4/saved-320.png" });
	await button(/^ลบ งาน/).click();
	await button("ยกเลิก").click();
	expect(await stored()).toHaveLength(1);
	await button(/^ลบ งาน/).click();
	await button("ยืนยันลบ").click();
	await page.reload();
	await expect(button(/เลือกไพ่ด้วยตัวเอง/)).toBeVisible();
	await expect(page.locator(".notebook")).toHaveCount(0);
	expect(await stored()).toEqual([]);
	expect(reads).toBe(1);
});

for (const width of [320, 390, 1366, 1920])
	test(
		"two choices, no required profile, report controls and free replay " +
			width,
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
			await expect(btn(/เลือกไพ่ด้วยตัวเอง/)).toBeEnabled();
			await expect(
				page.locator("input:visible,select:visible,textarea:visible"),
			).toHaveCount(0);

			await page.screenshot({ path: ".local/hero-" + width + ".png" });
			await page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }).click();
			await page.locator("textarea").fill("ย้ายงานดีไหม");
			await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
			await page.getByRole("button", { name: "เปิดไพ่ทั้งสี่ใบ" }).click();
			await page.locator(".deeper > summary").click();
			await expect(page.getByText(/วันนี้เหลือ 4/)).toBeVisible();
			await expect(page.locator(".spread-faces a")).toHaveCount(4);
			await page.locator(".spread-faces a").nth(2).click();
			await expect(page.locator("#face2")).toBeInViewport();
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
			await expect(page.locator(".spread-faces a")).toHaveCount(4);
			await page.locator(".deeper > summary").click();
			await expect(deep.getByLabel("ตอนนี้เป็นอย่างไร")).toHaveValue("3");
			expect(reads).toBe(1);
			await btn("กลับหน้าแรก").first().click();
			await btn(/ดูภาพรวมจากวันเกิด/).click();
			await expect(btn(/ดูรายงานภาพรวม/)).toBeEnabled();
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
	expect(
		await page
			.locator(".hero h1")
			.evaluate((el) => getComputedStyle(el).fontFamily),
	).toContain("Sarabun");
	expect(types).toContain("Sarabun");
	await page.locator(".doorways button").first().focus();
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
test("overview with birth date only and no cards exports without a second reservation", async ({
	page,
}) => {
	test.skip(!!process.env.DD_QA_URL);
	let reads = 0;
	page.on("request", (req) => {
		if (req.url().endsWith("/api/read")) reads++;
	});
	await page.goto("/");
	await page.getByRole("button", { name: /ดูภาพรวมจากวันเกิด/ }).click();

	for (const [i, v] of ["1", "2", "2533"].entries())
		if (i === 1) await page.getByLabel("เดือน", { exact: true }).selectOption(v.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(v);

	await page.getByRole("button", { name: "ดูรายงานภาพรวม" }).click();
	await page.locator(".deeper > summary").click();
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
test("compares actual matching notes, opens a primary source and downloads a cited report", async ({
	page,
}) => {
	test.skip(!!process.env.DD_QA_URL);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await page.getByRole("button", { name: /ดูภาพรวมจากวันเกิด/ }).click();

	for (const [i, v] of ["20", "08", "2534"].entries())
		if (i === 1) await page.getByLabel("เดือน", { exact: true }).selectOption(v.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(v);

	await page.getByRole("radio", { name: "ทราบเวลา", exact: true }).check();
	await page.locator("input[type=time]").fill("08:30");
	await page.getByRole("button", { name: "ดูรายงานภาพรวม" }).click();
	const pair = page
		.locator(".pair-reading")
		.filter({ hasText: "ผังไทย กับ ผังตะวันตก" });
	await pair.locator(":scope > summary").click();
	await expect(pair).toContainText("ผังไทย กับ ผังตะวันตก");
	await expect(pair).toContainText("สองมุมมองจากข้อมูลเดียวกัน");
	await page
		.locator(".overview-lead")
		.screenshot({ path: ".local/level4/comparison.png" });
	await page.getByText("อ่านคู่กับตำราจักรทีปนี").click();
	const source = page.getByText("ตำแหน่งข้อความในเล่ม").first();
	await source.click();
	await expect(
		page.getByRole("link", { name: /เปิดต้นฉบับหน้า/ }).first(),
	).toHaveAttribute("href", /\.pdf#page=(2[6-9]|3[01])$/);
	if (!(await page.locator(".deeper").evaluate((e) => e.hasAttribute("open"))))
		await page.locator(".deeper > summary").click();
	const section = page.locator("#situations");
	await section.getByLabel("เรื่องที่สนใจ").selectOption("money.6");
	await section.getByLabel("ตอนนี้เป็นอย่างไร").selectOption("2");
	await section.getByLabel("มุมที่อยากอ่าน").selectOption("2");
	const pdf = page.waitForEvent("download");
	await page.getByRole("button", { name: "ดาวน์โหลด PDF" }).click();
	await (await pdf).saveAs(".local/level4/combined.pdf");
});

test("compares different inputs before two readings of the same Sun on a tie", async ({
	page,
}) => {
	test.skip(!process.env.DD_TEST_STORE || !!process.env.DD_QA_URL);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	await page.getByRole("button", { name: /ดูภาพรวมจากวันเกิด/ }).click();

	for (const [i, v] of ["19", "11", "2487"].entries())
		if (i === 1) await page.getByLabel("เดือน", { exact: true }).selectOption(v.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(v);

	await page.getByRole("radio", { name: "ทราบเวลา", exact: true }).check();
	await page.locator("input[type=time]").fill("14:57");
	await page.getByRole("button", { name: "ดูรายงานภาพรวม" }).click();
	const lead = page.locator(".overview-lead");
	await expect(lead).toContainText("ควรถามให้ชัดว่ามีเงื่อนไขอะไรบ้าง");
	const pair = page
		.locator(".pair-reading")
		.filter({ hasText: "pair.details" });
	await pair.locator(":scope > summary").click();
	await expect(pair).toContainText("ถามถึงเงื่อนไขที่มักไม่มีใครพูดถึง");
	await expect(pair).toContainText("ใส่ใจรายละเอียดเล็ก ๆ ที่คนมักมองข้าม");
	await expect(pair).not.toContainText("สองมุมมองจากข้อมูลเดียวกัน");
	await lead.screenshot({ path: ".local/level4/priority-screen.png" });
	const pdf = page.waitForEvent("download");
	await page.getByRole("button", { name: "ดาวน์โหลด PDF" }).click();
	await (await pdf).saveAs(".local/level4/priority-reading.pdf");
});
