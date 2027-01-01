import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { inspectText } from "./contrast";
test.skip(!!process.env.DD_QA_URL, "local synthetic QA profile only");
for (const width of [320, 390, 1366, 1920])
	test("guest and no-code labels " + width, async ({ page }) => {
		await page.setViewportSize({ width, height: 860 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		const btn = (name: string) =>
			page.getByRole("button", { name, exact: true });
		async function both(name: string) {
			for (let i = 0; i < 2; i++) {
				const active = page.locator("button[aria-pressed=true]").first();
				if (await active.count()) {
					await active.hover();
					await active.focus();
				}
				await inspectText(page, name + i);
				await page.locator(".theme").click();
			}
		}
		await expect(
			page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }),
		).toBeEnabled();
		await both("home");
		await page.getByRole("button", { name: /ดูภาพรวมจากวันเกิด/ }).click();

		await expect(
			page.getByRole("combobox", { name: "เวลาเกิด", exact: true }),
		).toHaveValue("unknown");
		await both("picker");
		await btn("กลับไปเลือกใหม่").click();
		await page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }).click();
		await page.getByLabel(/อยากถามเรื่องอะไร/).fill("อยากเปลี่ยนงาน");
		await expect(btn("เปิดไพ่ทั้งสี่ใบ")).toBeDisabled();
		await btn("เลือกให้ฉัน").click();
		const response = page.waitForResponse((r) => r.url().endsWith("/api/read"));
		await btn("เปิดไพ่ทั้งสี่ใบ").click();
		expect((await response).request().postData()).not.toContain("อยากเปลี่ยนงาน");
		await expect(page.getByText(/วันนี้เหลือ 4 ครั้ง/)).toBeVisible();
		await both("reading");
		await btn("ถามเรื่องต่อไป").click();
		await expect(page.getByLabel(/อยากถามเรื่องอะไร/)).toHaveValue("");
		const qa = JSON.parse(readFileSync(".local/qa.json", "utf8"));
		await page.goto("/admin");
		await page.getByLabel("อีเมล").fill(qa.email);
		await page.getByLabel("รหัสผ่าน").fill(qa.password);
		await btn("เข้าสู่ระบบ").click();
		await btn("เพิ่มคำอ่านเรื่องงานตามผัง").click();
		await page.getByLabel("แสดงคำอ่านนี้เมื่อผังเป็น").last().selectOption("2");
		await both("new rule");
		await btn("ทดลองโมเดล").click();
		await expect(page.getByText(/ผลคำนวณไม่ตรงเงื่อนไข/)).toBeVisible();
		await page.getByLabel("ผังสมมติ").selectOption("2");
		await expect(page.getByText(/กฎของคุณที่ตรงเงื่อนไข 1/)).toBeVisible();
		await both("lab");
		await page.locator(".theme").click();
		await btn("ทดลองโมเดล").hover();
		await page.screenshot({ path: ".local/dark-lab-" + width + ".png" });
		page.on("dialog", (d) => d.accept());
		await btn("ออกจากระบบ").click();
		await expect(btn("เข้าสู่ระบบ")).toBeVisible();
	});
