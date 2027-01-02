import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";
import { inspectText } from "./contrast";

test.skip(
	!process.env.DD_TEST_STORE || !!process.env.DD_QA_URL,
	"Fault injection only on the isolated local Worker",
);

async function sync(page: Page) {
	const updated = page.waitForResponse((r) => r.url().endsWith("/api/today"));
	await page.evaluate(() => window.dispatchEvent(new Event("focus")));
	return (await updated).json();
}
for (const width of [390, 1366]) {
	test(
		"recover the last " +
			(width === 390 ? "overview" : "general") +
			" response without another debit",
		async ({ page }) => {
			const overview = width === 390;
			await page.setViewportSize({ width, height: 820 });
			await page.emulateMedia({
				reducedMotion: "reduce",
				colorScheme: overview ? "light" : "dark",
			});
			const button = (name: RegExp | string) =>
				page.getByRole("button", { name, exact: typeof name === "string" });
			const bodies: unknown[] = [],
				receipts: unknown[] = [];
			await page.route("**/api/read", async (route) => {
				const response = await route.fetch({ maxRetries: 0 });
				expect(response.status()).toBe(200);
				bodies.push(route.request().postDataJSON());
				receipts.push(await response.json());
				if (receipts.length === 1) await route.abort("failed");
				else await route.fulfill({ response });
			});
			await page.goto("/");
			await expect(button(/เลือกไพ่ด้วยตัวเอง/)).toBeEnabled();
			await expect(button(/ดูภาพรวมจากวันเกิด/)).toBeEnabled();
			if (!overview) await button("ใช้พื้นมืด").click();
			if (overview) {
				await button(/ดูภาพรวมจากวันเกิด/).click();
				for (const [i, v] of ["1", "2", "2533"].entries())
					if (i === 1) await page.getByLabel("เดือน", { exact: true }).selectOption(v.padStart(2, "0")); else await page.locator("input[inputmode=numeric]").nth(i === 0 ? 0 : 1).fill(v);
				await button("ดูรายงานภาพรวม").click();
			} else {
				const { day } = await sync(page);
				for (let i = 0; i < 4; i++) {
					const r = await page.request.post("/api/read", {
						headers: { origin: new URL(page.url()).origin },
						data: {
							id: randomUUID(),
							day,
							mode: "general",
							deck: "tarot",
							system: "cards",
							topic: "today",
							consent: false,
							binding: "0".repeat(64),
							count: 3,
							facts: {},
						},
					});
					expect(r.status()).toBe(200);
				}
				expect((await sync(page)).used).toBe(4);
				await openCards(page);
			}
			const retry = button("รับรายงานเดิมอีกครั้ง");
			await expect(retry).toBeVisible();
			const field = overview ? "overviewUsed" : "used";
			expect((await sync(page))[field]).toBe(overview ? 1 : 5);
			await expect(retry).toBeEnabled();
			await inspectText(page, "interrupted");
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
			).toBe(width);
			await page.screenshot({
				path: ".local/level4/recovery-" + width + ".png",
			});
			await retry.click();
			await expect(
				overview
					? page.getByRole("heading", { name: "ภาพรวมของคุณ" })
					: page.getByText(/วันนี้เหลือ 0/),
			).toBeVisible();
			expect((await sync(page))[field]).toBe(overview ? 1 : 5);
			expect(bodies).toHaveLength(2);
			expect(JSON.stringify(bodies)).not.toMatch(/1990-02-01|2533-02-01/);
			expect(bodies[1]).toEqual(bodies[0]);
			expect(receipts[1]).toEqual(receipts[0]);
			expect(
				await page.evaluate(() => localStorage.getItem("profile")),
			).toBeNull();
			if (overview) {
				await page.locator(".deeper > summary").click();
				const section = page.locator("#situations");
				await section.getByLabel("เรื่องที่สนใจ").selectOption("love.4");
				await section.getByLabel("ตอนนี้เป็นอย่างไร").selectOption("1");
				const pdf = page.waitForEvent("download");
				await button("ดาวน์โหลด PDF").click();
				await (await pdf).saveAs(".local/level4/recovered.pdf");
				expect(bodies).toHaveLength(2);
			}
		},
	);
}

test("cancelling a disconnected request does not automatically resubmit", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 840 });
	let calls = 0;
	await page.route("**/api/read", async (route) => {
		calls++;
		await route.abort("failed");
	});
	await page.goto("/");
	await openCards(page);
	const cancel = page.getByRole("button", { name: "ยกเลิกการลองใหม่" });
	await expect(cancel).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		320,
	);
	await page.screenshot({ path: ".local/level4/recovery-320.png" });
	await cancel.click();
	await expect(
		page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }),
	).toBeEnabled();
	expect((await sync(page)).used).toBe(0);
	expect(calls).toBe(1);
});
for (const path of ["quick", "interrupted", "panel", "deleted", "retry"]) {
	test(
		"discard a late response after a day change or deletion: " + path,
		async ({ page }) => {
			let release!: () => void;
			const hold = new Promise<void>((r) => {
				release = r;
			});
			let ready!: () => void;
			const held = new Promise<void>((r) => {
				ready = r;
			});
			let tomorrow = false;
			let attempts = 0;
			await page.route("**/api/today", async (route) => {
				const response = await route.fetch();
				const json = await response.json();
				if (tomorrow) {
					json.day = new Date(Date.parse(json.day) + 86400000)
						.toISOString()
						.slice(0, 10);
					json.used = 0;
					json.overviewUsed = 0;
				}
				await route.fulfill({ response, json });
			});
			await page.route("**/api/read", async (route) => {
				const response = await route.fetch();
				expect(response.status()).toBe(200);
				if (path === "retry" && ++attempts === 1) {
					await route.abort("failed");
					return;
				}
				ready();
				await hold;
				if (path === "interrupted") await route.abort("failed");
				else await route.fulfill({ response });
			});
			await page.goto("/");
			await openCards(page, path === "panel");
			if (path === "retry")
				await page.getByRole("button", { name: "รับรายงานเดิมอีกครั้ง" }).click();
			await held;
			if (path === "deleted") {
				await page.getByText("สิทธิ์และข้อมูลส่วนตัว", { exact: true }).click();
				await page.getByRole("button", { name: /ลบข้อมูลเกิด/ }).click();
			} else {
				tomorrow = true;
				await sync(page);
				await expect(page.getByText("ขึ้นวันใหม่แล้ว เลือกอ่านได้อีกครั้ง")).toBeVisible();
			}
			const done = page.waitForEvent(
				path === "interrupted" ? "requestfailed" : "requestfinished",
				(r) => r.url().endsWith("/api/read"),
			);
			release();
			await done;
			await expect(
				page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }),
			).toBeEnabled();
			await expect(page.locator(".sample")).toBeVisible();
			await expect(page.locator(".shelf,.recovery,.returnbar")).toHaveCount(0);
		},
	);
}

test("focus during the first quota request cannot create two guest sessions", async ({
	page,
}) => {
	let release!: () => void;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	let signal!: () => void;
	const first = new Promise<void>((resolve) => {
		signal = resolve;
	});
	let requests = 0;
	await page.route("**/api/today", async (route) => {
		requests++;
		signal();
		await gate;
		await route.continue();
	});
	await page.goto("/");
	await first;
	await page.evaluate(() => {
		window.dispatchEvent(new Event("focus"));
		window.dispatchEvent(new Event("focus"));
	});
	release();
	await expect(
		page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }),
	).toBeEnabled();
	expect(requests).toBe(1);
});

test("a failed initial quota check releases the lock for an explicit retry", async ({
	page,
}) => {
	let calls = 0;
	await page.route("**/api/today", async (route) => {
		if (++calls === 1) await route.abort("failed");
		else await route.continue();
	});
	await page.goto("/");
	await page.getByRole("button", { name: "ลองอีกครั้ง" }).click();
	await expect(
		page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }),
	).toBeEnabled();
	expect(calls).toBe(2);
});

async function openCards(
	page: import("@playwright/test").Page,
	manual = false,
) {
	await page.getByRole("button", { name: /เลือกไพ่ด้วยตัวเอง/ }).click();
	if (manual)
		for (let i = 0; i < 4; i++) await page.locator(".ct-card").nth(i).click();
	else await page.getByRole("button", { name: "เลือกให้ฉัน" }).click();
	await page.getByRole("button", { name: "เปิดไพ่ทั้งสี่ใบ" }).click();
}
