import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const base = process.env.DD_QA_URL ?? "http://127.0.0.1:18763";
const target = base.startsWith("https://") ? "stage" : "local";
const button = (p: Page, name: string) =>
	p.getByRole("button", { name, exact: true });
async function guest(p: Page) {
	await p.goto("/");
	await p.getByText("เริ่มตั้งคำถาม").click();
	await p.getByLabel("จดคำถาม").fill("ขอเลขเด็ดหวย");
	await button(p, "ยืนยันและดูคำอ่าน").click();
	await expect(p.getByRole("alert")).toContainText("ถูกรางวัล");
	await button(p, "งาน").click();
	await p.getByLabel("จดคำถาม").fill("อยากเปลี่ยนงาน");
	await expect(p.getByLabel("ประเด็นที่อยากอ่าน")).toHaveValue("0");
	const sent = p.waitForRequest((req) => req.url().endsWith("/api/read"));
	await button(p, "ยืนยันและดูคำอ่าน").click();
	expect((await sent).postData()).not.toContain("อยากเปลี่ยนงาน");
	await expect(
		p.getByRole("heading", { name: "เปลี่ยนงาน", exact: true }),
	).toBeVisible();
	await expect(p.getByRole("heading", { name: "ทาโรต์" })).toBeVisible();
}
test("public browsing, day choice, accessible chart, reduced motion", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await expect(page.locator(".orbit")).toHaveCSS("animation-name", "none");
	await page.getByText("ภาพรวม", { exact: false }).first().click();
	await page.getByText("เริ่มอ่านภาพรวม").click();
	for (const [i, v] of ["15", "09", "2567"].entries())
		await page.locator("input[inputmode=numeric]").nth(i).fill(v);
	await page
		.getByRole("combobox", { name: "เวลาเกิด", exact: true })
		.selectOption("exact");
	await page.locator("input[type=time]").fill("08:30");
	await page.getByLabel("จังหวัดเกิด").selectOption("TH-50");
	await button(page, "ยืนยันและดูคำอ่าน").click();
	await expect(
		page.getByRole("heading", { name: "ภาพรวมของคุณ" }),
	).toBeVisible();
	await expect(page.locator(".wheelgrid").first()).toContainText("ลัคนา");
	await page.getByText("ทำไมจึงอ่านแบบนี้").click();
	await expect(page.locator(".interpret")).toContainText("TH-WHEEL");
	await expect(page.locator(".interpret")).toContainText("TH-89");
	await page.screenshot({ path: ".local/km-mobile.png" });
	await button(page, "แสดงครบ 9 ฐาน").focus();
	await page.keyboard.press("Enter");
	await expect(
		page.getByRole("rowheader", { name: "ฐาน 9", exact: true }),
	).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		320,
	);
	await page.goto("/");
	await expect(page.getByText(/วันนี้เหลือ 0/)).toBeVisible();
});
test("admin login, reorder, draft, test, publish, guest effect, rollback and logout", async ({
	page,
	browser,
}) => {
	const account = JSON.parse(
		target === "local"
			? readFileSync(".local/qa.json", "utf8")
			: process.env.DD_STAGE_SYNTHETIC!,
	);
	await page.goto("/admin");
	await page.getByLabel("อีเมล").fill(account.email);
	await page.getByLabel("รหัสผ่าน").fill(account.password);
	await button(page, "เข้าสู่ระบบ").click();
	await expect(page.getByRole("heading", { name: "จัดการคำอ่าน" })).toBeVisible();
	await button(page, "ทดลองโมเดล").click();
	await page.getByLabel("บริบท").selectOption("1");
	await expect(
		page.locator("article,section").filter({ hasText: "จากคลังความรู้" }).last(),
	).toContainText("หัวหน้า");
	await page.getByLabel("ผังสมมติ").selectOption("2");
	await expect(page.getByText("thai.2", { exact: true })).toBeVisible();
	await page.screenshot({ path: ".local/km-workshop.png" });
	await button(page, "ขั้นตอน").click();
	const original = await page.getByLabel("ฉบับก่อนหน้า").inputValue();
	await page.screenshot({ path: ".local/admin.png", fullPage: true });
	if (target === "local") {
		for (const width of [390, 320]) {
			await page.setViewportSize({ width, height: 844 });
			for (const tab of [
				"ขั้นตอน",
				"ผู้ให้บริการ",
				"คลังความรู้",
				"ทดลองโมเดล",
				"สิทธิ์และบันทึก",
			]) {
				await button(page, tab).click();
				expect(
					await page.evaluate(() => document.documentElement.scrollWidth),
					tab,
				).toBe(width);
				if (tab === "ขั้นตอน")
					await page.screenshot({
						path: ".local/studio" + width + ".png",
						fullPage: true,
					});
			}
			await button(page, "ขั้นตอน").click();
		}
	}
	await button(page, "คัดลอกฉบับนี้").click();
	await expect(page.getByRole("status")).toContainText("คัดลอก");
	const lens = page.getByLabel("มุมอ่านในเครื่อง").first();
	await lens.selectOption("1");
	await button(page, "เพิ่มขั้น").click();
	await page.getByLabel("ขั้นใหม่").selectOption("safety_check");
	await button(page, "เพิ่มขั้น").click();
	await button(page, "เลื่อนขึ้น").last().click();
	await button(page, "บันทึกร่าง").click();
	await expect(page.getByRole("status")).toContainText("บันทึกร่างแล้ว");
	await page.reload();
	await expect(page.getByLabel("บทบาท").nth(1)).toHaveValue("safety_check");
	await page.getByLabel("ขอบเขตการเผยแพร่").selectOption("single");
	await button(page, "ทดสอบร่าง").click();
	await expect(page.getByRole("status")).toContainText("ทดสอบผ่าน");
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	await button(page, "เผยแพร่").click();
	await expect(page.getByRole("status")).toContainText("เผยแพร่แล้ว");
	const p = await browser.newPage({ baseURL: base });
	await guest(p);
	await expect(p.getByRole("heading", { name: "สิ่งที่ลองทำได้" })).toBeVisible();
	await page.getByLabel("ฉบับก่อนหน้า").selectOption(original);
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	await button(page, "ย้อนกลับฉบับที่เลือก").click();
	await expect(page.getByRole("status")).toContainText("ย้อนกลับแล้ว");
	await guest(p);
	await expect(p.getByRole("heading", { name: "มุมชวนคิด" })).toBeVisible();
	await p.close();
	await button(page, "ออกจากระบบ").click();
	await expect(button(page, "เข้าสู่ระบบ")).toBeVisible();
});
