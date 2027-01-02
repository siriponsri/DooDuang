import { test, expect, type Cookie } from "@playwright/test";
import { readFileSync } from "node:fs";
import { inspectText } from "./contrast";
test.skip(!!process.env.DD_QA_URL, "local synthetic QA profile only");
// One admin session serves every width. Password checks are limited to 10 in 10 minutes.
let session: Cookie[] = [];
for (const width of [320, 390, 1366, 1920])
	test("guest and no-code labels " + width, async ({ page, context }) => {
		await page.setViewportSize({ width, height: 860 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");
		const btn = (name: string) =>
			page.getByRole("button", { name, exact: true });
		async function both(name: string) {
			for (let i = 0; i < 2; i++) {
				const active = page.locator("button[aria-pressed=true]:visible").first();
				if (await active.count()) {
					await active.hover();
					await active.focus();
				}
				await inspectText(page, name + i);
				await page.locator(".theme").click();
			}
		}
		await expect(
			page.getByRole("button", { name: /เปิดไพ่สามใบ/ }),
		).toBeEnabled();
		await both("home");
		await page.getByRole("button", { name: /ดวง 12 เดือน/ }).click();

		await expect(page.locator("input[type=time]")).toHaveValue("");
		await both("picker");
		await btn("กลับหน้าแรก").click();
		await page.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
		await expect(btn("เปิดไพ่ทั้งสามใบ")).toBeDisabled();
		await btn("เลือกให้ฉัน").click();
		const response = page.waitForResponse((r) => r.url().endsWith("/api/read"));
		await btn("เปิดไพ่ทั้งสามใบ").click();
		expect((await response).request().postDataJSON().consent).toBe(false);
		await expect(page.locator(".tr-line > li")).toHaveCount(3);
		await both("reading");
		await btn("เปิดไพ่เรื่องต่อไป").click();
		const qa = JSON.parse(readFileSync(".local/qa.json", "utf8"));
		await context.addCookies(session);
		await page.goto("/admin");
		if (!session.length) {
			await page.getByLabel("อีเมล").fill(qa.email);
			await page.getByLabel("รหัสผ่าน").fill(qa.password);
			await btn("เข้าสู่ระบบ").click();
		}
		await page.locator(".re-field textarea").first().fill("{ไม่ใช่ช่องวันที่}");
		await expect(page.locator(".re-error")).toBeVisible();
		await both("predictions");
		await btn("กลับไปใช้ข้อความเดิม").click();
		session = (await context.cookies()).filter((x) => x.name === "__Host-admin");
		await btn("คลังความรู้").click();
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
		if (width < 1920) return;
		page.on("dialog", (d) => d.accept());
		await btn("ออกจากระบบ").click();
		await expect(btn("เข้าสู่ระบบ")).toBeVisible();
	});
