import { expect, test } from "@playwright/test";
for (const width of [320, 390, 1366])
	test("readable Thai and interactive chart " + width, async ({ page }) => {
		test.skip(!!process.env.DD_QA_URL && !process.env.DD_STAGE_SYNTHETIC);
		await page.setViewportSize({ width, height: width > 900 ? 800 : 844 });
		await page.emulateMedia({
			reducedMotion: width === 320 ? "reduce" : "no-preference",
		});
		await page.goto("/");
		await page.evaluate(() => document.fonts.ready);
		await page.screenshot({ path: ".local/home" + width + ".png" });
		await page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }).click();
		await page
			.getByLabel(/อยากถามเรื่องอะไร/)
			.fill("ไม่ได้อยากย้ายงาน แค่อยากเปลี่ยนทีม");
		await expect(page.locator(".match")).toContainText("ขอเปลี่ยนทีม");
		await page.getByText(/ข้ามหัวข้อนี้/).click();
		await page.getByText("ใช้หัวข้อนี้อีกครั้ง").click();
		await page.screenshot({
			path: ".local/ask" + width + ".png",
			animations: "disabled",
		});
		await page.getByText("สับไพ่", { exact: true }).click();
		await page.evaluate(() => document.fonts.ready);
		expect(
			await page.evaluate(() =>
				document.fonts.check("18px Sarabun", "คำถามที่อยากรู้"),
			),
		).toBeTruthy();
		await page
			.locator(".ct-fan")
			.evaluate((e) =>
				Promise.all(
					e
						.getAnimations({ subtree: true })
						.map((a) => a.finished.catch(() => {})),
				),
			);
		await page
			.locator(".card-table")
			.screenshot({ path: ".local/picker" + width + ".png" });
		for (const size of [78, 36, 12, 12]) {
			const cards = page.locator(".ct-card");
			await expect(cards).toHaveCount(size);
			if (size === 78) {
				await page.getByText("กางทุกใบ").click();
				await expect(page.locator(".ct-open .ct-card")).toHaveCount(78);
				await page.getByText("เรียงเป็นแถว").click();
			}
			await expect(page.locator(".ct-instruction")).toContainText(size + " ใบ");
			if (size === 36) {
				await page.getByText("กางทุกใบ").click();
				await expect(page.locator(".ct-open")).toBeVisible();
				await page.locator(".ct-open").screenshot({
					path: ".local/open" + width + ".png",
					animations: "disabled",
				});
				await cards.last().click();
			} else if (size === 78) {
				await cards.first().press("End");
				await expect(cards.last()).toBeFocused();
				await page.keyboard.press("Enter");
			} else {
				await page.getByRole("button", { name: "เลื่อนไพ่ไปทางขวา" }).click();
				await cards.last().click();
			}
		}
		const request = page.waitForResponse((r) => r.url().endsWith("/api/read"));
		await page.getByText("เปิดไพ่ทั้งสี่ใบ", { exact: true }).click();
		const res = await request;
		expect(res.request().postData()).not.toContain("ย้ายงาน");
		const result = await res.json();
		expect(result.cards).toHaveLength(4);
		await expect(page.locator(".spread-faces a")).toHaveCount(4);
		await expect(page.locator(".verdict")).toContainText("ทีมใหม่");
		await page.screenshot({
			path: ".local/result" + width + ".png",
			animations: "disabled",
		});
		await expect(page.locator("#face0")).toBeVisible();
		await page.getByRole("button", { name: "อ่านใบถัดไป" }).click();
		await expect(page.locator("#face1")).toBeVisible();
		await expect(page.getByRole("button", { name: "อ่านใบถัดไป" })).toBeFocused();
		await expect(page.locator("#face0")).toBeHidden();
		await page.locator(".spread-faces a").nth(3).click();
		await expect(page.locator("#face3")).toBeVisible();
		const replay = await page.request.post("/api/read", {
			headers: { origin: new URL(page.url()).origin },
			data: res.request().postDataJSON(),
		});
		expect((await replay.json()).cards).toEqual(result.cards);
		expect((await (await page.request.get("/api/today")).json()).used).toBe(1);
		await page.locator(".returnbar button").click();
		await page.getByRole("button", { name: /ดูภาพรวมจากวันเกิด/ }).click();
		await page.screenshot({
			path: ".local/birth" + width + ".png",
			animations: "disabled",
		});
		for (const [i, v] of ["12", "06", "2533"].entries())
			if (i === 1) await page.getByLabel("เดือน", { exact: true }).selectOption(v.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(v);
		await page.getByRole("radio", { name: "ทราบเวลา", exact: true }).check();
		await page.locator("input[type=time]").fill("10:30");
		await page.getByRole("button", { name: "ดูรายงานภาพรวม" }).click();
		await expect(page.locator(".cards-report")).toHaveCount(0);
		const box = page.locator(".graphbox");
		await expect(box).toBeVisible();
		await expect(box).toContainText("ปีปัจจุบัน");
		const chart = box.locator("svg");
		const before = await box.locator("select").inputValue();
		const dest = before === "6" ? 4 : 6;
		const w = await chart.evaluate((el) => el.getBoundingClientRect().width);
		await chart.click({ position: { x: (w * (38 + 32 * dest)) / 410, y: 44 } });
		await expect(box.locator("select")).toHaveValue(String(dest));
		await expect(box).toContainText("ปีที่เลือก");
		await box.getByRole("button", { name: "ปีนี้" }).click();
		await expect(box.locator("select")).toHaveValue(before);
		const sel = await box.locator("select").boundingBox();
		const right = await box
			.getByRole("button", { name: "ปีถัดไป" })
			.boundingBox();
		expect(sel!.x + sel!.width).toBeLessThanOrEqual(right!.x + 1);
		await box.screenshot({ path: ".local/graph" + width + ".png" });
		await page.locator(".theme").click();
		const wheel = page.locator(".wheelgrid").first();
		await wheel.locator("button").nth(3).click();
		await expect(wheel.locator("button").nth(3)).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		await wheel.screenshot({ path: ".local/wheel" + width + ".png" });
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBe(width);
	});
