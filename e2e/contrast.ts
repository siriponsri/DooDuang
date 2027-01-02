import { expect, type Page } from "@playwright/test";
// The palette is opaque. Fail explicitly on transparency or filters rather than guessing a blended colour.
export async function inspectText(page: Page, name: string) {
	expect(await page.locator("body").innerText(), name).not.toMatch(
		/[\u00b7\u2022\u2013\u2014]|--/,
	);
	const result = await page.evaluate(() => {
		const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
		const lum = (s: string) =>
			rgb(s)
				.slice(0, 3)
				.reduce((sum, n, i) => {
					const x = n / 255;
					return (
						sum +
						[0.2126, 0.7152, 0.0722][i] *
							(x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
					);
				}, 0);
		const issues: string[] = [];
		let count = 0,
			min = 21;
		for (const el of document.querySelectorAll<HTMLElement>(".page *")) {
			if (
				!el.getClientRects().length ||
				el.closest("svg") ||
				el.tagName === "OPTION" ||
				(el instanceof HTMLInputElement && /checkbox|radio/.test(el.type))
			)
				continue;
			if (
				!el.matches("input,textarea,select") &&
				![...el.childNodes].some(
					(n) => n.nodeType === 3 && n.textContent?.trim(),
				)
			)
				continue;
			if (el.offsetHeight === 0) continue;
			let bg = "";
			let node: HTMLElement | null = el;
			while (node) {
				const style = getComputedStyle(node);
				if (style.display === "none" || style.visibility === "hidden") {
					bg = "";
					break;
				}
				if (Number(style.opacity) !== 1 || style.filter !== "none")
					issues.push(el.tagName + " opacity/filter");
				if (!bg && rgb(style.backgroundColor)[3] !== 0)
					bg = style.backgroundColor;
				node = node.parentElement;
			}
			if (!bg) continue;
			const colors = [getComputedStyle(el).color];
			if (el.matches("input[placeholder],textarea[placeholder]"))
				colors.push(getComputedStyle(el, "::placeholder").color);
			for (const fg of colors) {
				const a = lum(fg),
					b = lum(bg),
					ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
				min = Math.min(min, ratio);
				count++;
				if (ratio < 4.5 || rgb(fg).length === 4 || rgb(bg).length === 4)
					issues.push(
						el.tagName +
							" " +
							el.className +
							" " +
							fg +
							" on " +
							bg +
							" " +
							ratio.toFixed(2),
					);
			}
		}
		return { issues, count, min, width: document.documentElement.scrollWidth };
	});
	console.log(
		name,
		result.count,
		"min",
		result.min.toFixed(2),
		"width",
		result.width,
	);
	expect(result.count).toBeGreaterThan(6);
	expect(result.issues, name).toEqual([]);
	expect(result.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
}
