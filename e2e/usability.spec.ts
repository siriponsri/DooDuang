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
		await expect(page.getByText("เลือกศาสตร์เอง")).toBeEnabled();
		await both("home");
		await btn("เลือกศาสตร์เอง").click();
		await btn("งาน").click();
		await page.getByText("ยังไม่รู้ว่าจะอ่านแบบไหนดี").click();
		await btn("มีแค่วันเกิด กราฟชีวิต").click();
		await page.getByText("เพิ่มเวลาและจังหวัดเกิดเพื่อดูลัคนา").click();

		await expect(
			page.getByRole("combobox", { name: "เวลาเกิด", exact: true }),
		).toHaveValue("unknown");
		await both("picker");
		await btn("ไม่ใช้วันเกิด เปิดไพ่").click();
		await page.getByLabel("จดคำถาม").fill("อยากเปลี่ยนงาน");
		await btn("ยืนยันและดูคำอ่าน").click();
		await expect(page.getByText(/วันนี้เหลือ 4 ครั้ง/)).toBeVisible();
		await both("reading");
		await btn("เริ่มคำถามใหม่").click();
		await expect(page.getByLabel("จดคำถาม")).toHaveValue("");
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
