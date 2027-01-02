import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { contentEdition } from "../src/catalog";
import { ownerStatement } from "../src/policy";
import { originals } from "../src/readings";

const base =
	process.env.DD_QA_URL ?? process.env.DD_LOCAL_URL ?? "http://127.0.0.1:18763";
const target = base.startsWith("https://") ? "stage" : "local";
const button = (p: Page, name: string) =>
	p.getByRole("button", { name, exact: true });
async function guest(p: Page) {
	await p.goto("/");
	await p.getByRole("button", { name: /เปิดไพ่สามใบ/ }).click();
	await expect(button(p, "เปิดไพ่ทั้งสามใบ")).toBeDisabled();
	await button(p, "เลือกให้ฉัน").click();
	const response = p.waitForResponse((r) => r.url().endsWith("/api/read"));
	await button(p, "เปิดไพ่ทั้งสามใบ").click();
	const receipt = await response;
	expect(receipt.request().postDataJSON().picks).toHaveLength(3);
	expect(receipt.request().postDataJSON().consent).toBe(false);
	await expect(p.locator(".tr-result")).toBeVisible();
	return { data: receipt.request().postDataJSON(), result: await receipt.json() };
}
test("public year reading preserves rights and privacy", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await expect(page.locator(".hm-year polyline")).toHaveCSS("animation-name", "none");
	await page.getByRole("button", { name: /ดวง 12 เดือน/ }).click();
	await page.locator("input[inputmode=numeric]").first().fill("15");
	await page.locator("#birth-month").selectOption("09");
	await page.locator("input[inputmode=numeric]").last().fill("2567");
	await page.locator("input[type=time]").fill("08:30");
	const response = page.waitForResponse((r) => r.url().endsWith("/api/read"));
	await button(page, "ดูดวง 12 เดือนข้างหน้า").click();
	expect((await response).request().postData()).not.toMatch(/2567|2024-09-15|08:30|birth|name/i);
	await expect(page.locator(".yr-years ol > li")).toHaveCount(12);
	await page.locator(".yr-source summary").focus();
	await page.keyboard.press("Enter");
	await expect(page.locator(".yr-source")).toHaveAttribute("open", "");
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
	await page.getByRole("button", { name: "กลับหน้าแรก" }).first().click();
	await expect(page.locator(".hm-year")).toBeDisabled();
	await expect(page.getByRole("button", { name: /เปิดไพ่สามใบ/ })).toBeEnabled();
});
test("admin login, reorder, draft, test, publish, guest read, rollback and logout", async ({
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
	await button(page, "คลังความรู้").click();
	await page.getByText("ค้นตำราและวิธีเทียบคำอ่าน").click();
	await page
		.getByLabel("ค้นด้วยดาว ราศี เลขหน้า หรือคำในบทอ่าน")
		.fill("chak.22.sagittarius.2");
	await expect(page.getByText(/พบข้อความจากตำรา 1 รายการ/)).toBeVisible();
	await page.getByText("ค้นตำราและวิธีเทียบคำอ่าน").click();
	await page.getByText("นำเข้าและส่งออกคำอ่านของผู้ดูแล").click();
	const rules = [
		{
			id: "preview_entry",
			system: "life",
			topic: "work",
			value: 1,
			title: "หัวข้อทดลอง",
			text: "ควรตรวจขอบเขตก่อนรับงาน",
			source: "DD-ORIGINAL",
			section: "บททดลองเรื่องงาน",
			verified: true,
			rights: "original",
		},
	];
	await page.getByLabel("เลือกไฟล์คลังคำอ่าน").setInputFiles({
		name: "rules.json",
		mimeType: "application/json",
		buffer: Buffer.from(
			JSON.stringify({
				format: "DooDuang.rules.1",
				edition: contentEdition,
				base: 0,
				rules,
			}),
		),
	});
	await expect(
		page
			.locator("[data-km-row] input")
			.and(page.locator('[value="หัวข้อทดลอง"]')),
	).toHaveCount(0);
	await button(page, "เพิ่มรายการใหม่ลงในร่าง").click();
	const imported = page
		.locator("[data-km-row]")
		.filter({ has: page.locator('[value="หัวข้อทดลอง"]') });
	await expect(imported.getByRole("checkbox")).not.toBeChecked();
	const download = page.waitForEvent("download");
	await button(page, "ส่งออกคำอ่านในร่าง").click();
	const downloaded = JSON.parse(
		readFileSync(await (await download).path(), "utf8"),
	);
	expect(downloaded.rules).toContainEqual({ ...rules[0], verified: false });
	await imported.getByRole("button", { name: "ลบรายการ" }).click();
	await expect(imported).toHaveCount(0);
	await page.getByText("นำเข้าและส่งออกคำอ่านของผู้ดูแล").click();
	await page.getByText(/เปิดดูบทอ่านตามสถานการณ์/).click();
	const deep = page.locator("#situations");
	await deep.getByLabel("เรื่องที่สนใจ").selectOption("today.18");
	await deep.getByLabel("ตอนนี้เป็นอย่างไร").selectOption("4");
	await deep.getByLabel("มุมที่อยากอ่าน").selectOption("11");
	await expect(deep).toContainText("deep.today.18.11.4");
	await button(page, "ทดลองโมเดล").click();
	await page.getByLabel("บริบท").selectOption("1");
	await expect(
		page.locator("article,section").filter({ hasText: "จากคลังความรู้" }).last(),
	).toContainText("ทักษะที่อยากพัฒนา");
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
				"คำทำนาย",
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
	// A previous scenario may have started from a multi-step template. Keep the
	// first draft step in the test copy and restore the complete active revision below.
	const removeStep = button(page, "ลบขั้น");
	for (let remaining = await removeStep.count(); remaining > 1; remaining--)
		await removeStep.last().click();
	const lens = page.getByLabel("มุมอ่านในเครื่อง").first();
	const oldLens = await lens.inputValue();
	const newLens = oldLens === "1" ? "0" : "1";
	await lens.selectOption(newLens);
	await button(page, "เพิ่มขั้น").click();
	await page.getByLabel("ขั้นใหม่").selectOption("safety_check");
	await button(page, "เพิ่มขั้น").click();
	await button(page, "เลื่อนขึ้น").last().click();
	await button(page, "บันทึกร่าง").click();
	await expect(page.getByRole("status")).toContainText("บันทึกร่างแล้ว");
	await page.reload();
	await button(page, "ขั้นตอน").click();
	await expect(page.getByLabel("บทบาท").nth(1)).toHaveValue("safety_check");
	await page.getByLabel("ขอบเขตการเผยแพร่").selectOption("general");
	await button(page, "ทดสอบร่าง").click();
	await expect(page.getByRole("status")).toContainText("ทดสอบผ่าน");
	await expect(page.getByRole("status")).toContainText("15 กรณี");
	const adminState = async () =>
		(await page.request.get("/api/admin/state")).json();
	const verified = await adminState();
	expect(verified.testedScope).toBe("general");
	const rejected = await page.request.post("/api/admin/change", {
		headers: { origin: base, "X-CSRF": verified.csrf },
		data: {
			action: "publish",
			scope: "overview",
			generation: verified.generation,
		},
	});
	expect(rejected.status()).toBe(400);
	expect((await rejected.json()).error).toBe("test");
	expect((await adminState()).id).toBe(verified.id);
	await page.getByLabel("ขอบเขตการเผยแพร่").selectOption("all");
	await expect(button(page, "เผยแพร่")).toBeDisabled();
	await expect(page.getByText(/ขอบเขตนี้ต่างจากที่ทดสอบไว้/)).toBeVisible();
	await page.getByLabel("ขอบเขตการเผยแพร่").selectOption("general");
	await expect(button(page, "เผยแพร่")).toBeEnabled();
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	await button(page, "เผยแพร่").click();
	await expect(page.getByRole("status")).toContainText("เผยแพร่แล้ว");
	const released = await adminState();
	expect(released.testedScope).toBeNull();
	expect(released.active.general).toEqual(verified.draft.general);
	expect(released.active.single).toEqual(verified.active.single);
	expect(released.active.overview).toEqual(verified.active.overview);
	const stale = await page.request.post("/api/admin/change", {
		headers: { origin: base, "X-CSRF": verified.csrf },
		data: { action: "test", generation: verified.generation, scope: "general" },
	});
	expect(stale.status()).toBe(409);
	const p = await browser.newPage({ baseURL: base });
	const originalRead = await guest(p);
	await expect(p.locator(".tr-result")).toBeVisible();
	await page.getByLabel("ฉบับก่อนหน้า").selectOption(original);
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	await button(page, "ย้อนกลับฉบับที่เลือก").click();
	await expect(page.getByRole("status")).toContainText("ย้อนกลับแล้ว");
	const restored = await adminState();
	expect(restored.active.general).toEqual(verified.active.general);
	await guest(p);
	await expect(p.locator(".tr-result")).toBeVisible();
	// The original reading must retain the exact published choice after rollback.
	const headers = { origin: base };
	const replay = await p.request.post("/api/read", {
		headers,
		data: originalRead.data,
	});
	expect(replay.status()).toBe(200);
	expect(await replay.json()).toEqual(originalRead.result);
	expect((await (await p.request.get("/api/today")).json()).used).toBe(2);
	const votes = await Promise.all(
		[1, -1].map((value) =>
			p.request.post("/api/feedback", {
				headers,
				data: { id: originalRead.result.id, value },
			}),
		),
	);
	expect(votes.map((r) => r.status()).sort()).toEqual([200, 409]);
	await p.close();
	await button(page, "ออกจากระบบ").click();
	await expect(button(page, "เข้าสู่ระบบ")).toBeVisible();
});
test("the owner edits a prediction and guests read it until it is put back", async ({
	page,
	browser,
}) => {
	const account = JSON.parse(
		target === "local"
			? readFileSync(".local/qa.json", "utf8")
			: process.env.DD_STAGE_SYNTHETIC!,
	);
	// A new guest each time, with the same birth date, so the same line is on the page.
	async function year() {
		const guestPage = await browser.newPage({ baseURL: base });
		await guestPage.goto("/");
		await guestPage.getByRole("button", { name: /ดวง 12 เดือน/ }).click();
		await guestPage.locator("input[inputmode=numeric]").first().fill("15");
		await guestPage.locator("#birth-month").selectOption("09");
		await guestPage.locator("input[inputmode=numeric]").last().fill("2533");
		await button(guestPage, "ดูดวง 12 เดือนข้างหน้า").click();
		const text = await guestPage.locator(".yr-readings section p").nth(1).innerText();
		await guestPage.close();
		return text;
	}
	const shipped = await year();
	const edited = "งานที่รอจะได้คำตอบในเดือน{ชื่อเดือน}";

	await page.goto("/admin");
	await page.getByLabel("อีเมล").fill(account.email);
	await page.getByLabel("รหัสผ่าน").fill(account.password);
	await button(page, "เข้าสู่ระบบ").click();
	const publish = button(page, "เผยแพร่คำทำนาย");
	await expect(publish).toBeDisabled();
	// Paste the sentence exactly as the guest page shows it.
	await page.getByLabel("ค้นจากข้อความที่เห็นบนเว็บ").fill(shipped);
	await page.locator(".re-hits button").first().click();
	const field = page.locator(".re-field textarea:focus");
	await expect(field).toHaveValue(/{ชื่อเดือน}/);
	const key = (await field.getAttribute("id"))!;
	const line = page.locator(`[id="${key}"]`);
	await line.fill("งานที่รอจะได้คำตอบ");
	await expect(page.locator(".re-error")).toContainText("ต้องมี {ชื่อเดือน}");
	await expect(publish).toBeDisabled();
	await line.fill(edited);
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	await publish.click();
	await expect(page.getByRole("status")).toContainText("เผยแพร่แล้ว");
	expect(await year()).toMatch(/^งานที่รอจะได้คำตอบในเดือน[ก-๙]+$/);

	await page.reload();
	await page.locator(".re-hits button").first().click();
	await expect(line).toHaveValue(edited);
	await button(page, "กลับไปใช้ข้อความเดิม").click();
	await page.getByLabel("ยืนยันรหัสผ่าน").fill(account.password);
	const publishing = page.waitForRequest(
		(r) => r.url().endsWith("/api/admin/change") && r.postDataJSON().action === "publish",
	);
	await publish.click();
	// The page sends a derived password, so the requests below reuse it.
	const { password } = (await publishing).postDataJSON();
	await expect(page.getByRole("status")).toContainText("เผยแพร่แล้ว");
	expect(await year()).toBe(shipped);

	// Every line rewritten at full length is the heaviest release the host must accept.
	async function release(readings: Record<string, string>) {
		for (const action of ["save", "approve", "test", "publish"]) {
			// The shipped texts need no approval.
			if (action === "approve" && !Object.keys(readings).length) continue;
			const now = await (await page.request.get("/api/admin/state")).json();
			const sent = await page.request.post("/api/admin/change", {
				headers: { origin: base, "X-CSRF": now.csrf },
				data: {
					action,
					generation: now.generation,
					...(action === "save" && { body: { ...now.draft, readings } }),
					...(action === "approve" && { statement: ownerStatement }),
					...(/approve|publish/.test(action) && { password }),
				},
			});
			expect(sent.status(), action + " " + (await sent.text())).toBe(200);
		}
	}
	const before = (await (await page.request.get("/api/admin/state")).json())
		.active.readings;
	try {
		await release(
			Object.fromEntries(
				[...originals].map(([key, text]) => [
					key,
					(text.match(/{[dm]}/)?.[0] ?? "").padEnd(240, "ก"),
				]),
			),
		);
		expect(await year()).toMatch(/ก{200}$/);
	} finally {
		await release(before);
	}
});
