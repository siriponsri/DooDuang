import { it, expect } from "vitest";
import {
	listPages,
	savePage,
	removePages,
	readPage,
	prefix,
} from "../src/savedText";
function memory() {
	const db = new Map<string, string>();
	return {
		get length() {
			return db.size;
		},
		key: (i: number) => [...db.keys()][i] ?? null,
		getItem: (key: string) => db.get(key) ?? null,
		setItem: (key: string, val: string) => {
			db.set(key, val);
		},
		removeItem: (key: string) => {
			db.delete(key);
		},
		clear() {
			throw Error("unscoped clear");
		},
	} as Storage;
}
const page = {
	date: "1 มกราคม 2570",
	title: "เรื่องงาน",
	edition: "K5.1",
	passages: [
		{
			title: "การเปลี่ยนงาน",
			body: "เทียบหน้าที่ของทั้งสองงาน",
			references: [
				{
					source_id: "DD-ORIGINAL",
					system_id: "reflection",
					school_id: "creative",
					rule_id: "reflection.situation.v1",
					content_version: "K5.1",
					id: "work.0",
				},
			],
		},
	],
};
it("persists only selected text and removes only notebook keys", () => {
	const store = memory();
	store.setItem("profile", "preserved");
	const withExtra = {
		...page,
		binding: "private",
		question: "private",
		chart: {},
		id: "private",
		passages: [
			{
				...page.passages[0],
				profile: "private",
				references: [
					{ ...page.passages[0].references[0], birthday: "private" },
				],
			},
		],
	};
	const key = savePage(store, withExtra);
	const key2 = savePage(store, page);
	expect(listPages(store)).toHaveLength(2);
	expect(readPage(store, key)).toEqual(page);
	expect(store.getItem(key)).not.toContain("private");
	removePages(store, [key, "profile"]);
	expect(readPage(store, key)).toBeNull();
	expect(listPages(store)).toEqual([key2]);
	expect(store.getItem("profile")).toBe("preserved");
});
it("opens an early local copy without modifying storage or inventing citation fields", () => {
	const store = memory(),
		key = prefix + "preview";
	const raw = JSON.stringify({
		...page,
		passages: [
			{
				title: "ไพ่",
				body: "ชะลอการตัดสินใจ",
				reference: "DD-ORIGINAL / tarot / major-9 / K5.1",
			},
		],
	});
	store.setItem(key, raw);
	const previous = readPage(store, key);
	expect(previous?.passages[0]).toEqual({
		title: "ไพ่",
		body: "ชะลอการตัดสินใจ",
		legacy: "DD-ORIGINAL / tarot / major-9 / K5.1",
		references: [],
	});
	expect(store.getItem(key)).toBe(raw);
	expect(() => savePage(store, previous!)).toThrow();
	removePages(store, [key]);
	expect(store.getItem(key)).toBeNull();
});
it("keeps damaged records deletable without treating them as pages", () => {
	const store = memory();
	for (const raw of [
		"{",
		"null",
		"x".repeat(130000),
		JSON.stringify({ ...page, passages: [null] }),
		JSON.stringify({
			...page,
			passages: [{ ...page.passages[0], references: [{ source_id: "only" }] }],
		}),
	]) {
		store.setItem(prefix + "bad", raw);
		expect(readPage(store, prefix + "bad")).toBeNull();
		expect(listPages(store)).toEqual([prefix + "bad"]);
		removePages(store, listPages(store));
		expect(listPages(store)).toEqual([]);
	}
	expect(() => savePage(store, { ...page, passages: [] })).toThrow();
});
