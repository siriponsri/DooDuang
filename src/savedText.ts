// Only a reader-selected text edition belongs here. No form, chart, request
// identifiers, cookies or raw user notes. One key per save avoids cross-tab loss.
export const prefix = "dd.notebook.1.";
export type Reference = {
	source_id: string;
	system_id: string;
	school_id: string;
	rule_id: string;
	content_version: string;
	id: string;
};
export type Passage = {
	title: string;
	body: string;
	references: Reference[];
	legacy?: string;
};
export type Page = {
	date: string;
	title: string;
	edition: string;
	passages: Passage[];
};
function plain(value: unknown): value is string {
	return typeof value === "string" && value.length > 0 && value.length <= 2000;
}
function isPage(x: unknown): x is Page {
	if (!x || typeof x !== "object") return false;
	const p = x as Page;
	return (
		plain(p.title) &&
		plain(p.date) &&
		plain(p.edition) &&
		Array.isArray(p.passages) &&
		p.passages.length > 0 &&
		p.passages.length <= 100 &&
		p.passages.every(
			(y) =>
				y &&
				plain(y.title) &&
				plain(y.body) &&
				Array.isArray(y.references) &&
				y.references.length > 0 &&
				y.references.length <= 12 &&
				y.references.every(
					(r: Reference) =>
						r &&
						plain(r.source_id) &&
						plain(r.system_id) &&
						plain(r.school_id) &&
						plain(r.rule_id) &&
						plain(r.content_version) &&
						plain(r.id),
				),
		)
	);
}
export function savePage(storage: Storage, page: Page) {
	if (!isPage(page)) throw Error("invalid page");
	const { date, title, edition, passages } = page;
	const text = JSON.stringify({
		date,
		title,
		edition,
		passages: passages.map(({ title, body, references }) => ({
			title,
			body,
			references: references.map(
				({
					source_id,
					system_id,
					school_id,
					rule_id,
					content_version,
					id,
				}) => ({
					source_id,
					system_id,
					school_id,
					rule_id,
					content_version,
					id,
				}),
			),
		})),
	});
	if (text.length > 128000) throw Error("page too long");
	const key = prefix + Date.now() + "." + crypto.randomUUID();
	storage.setItem(key, text);
	return key;
}
export function listPages(storage: Storage) {
	const keys: string[] = [];
	for (let i = 0; i < storage.length; i++) {
		const k = storage.key(i);
		if (k?.startsWith(prefix)) keys.push(k);
	}
	return keys.sort().reverse();
}
export function readPage(storage: Storage, key: string): Page | null {
	if (!key.startsWith(prefix)) return null;
	const raw = storage.getItem(key);
	if (!raw || raw.length > 128000) return null;
	try {
		const page: unknown = JSON.parse(raw);
		if (isPage(page)) {
			// Never display extra fields injected into a current record.
			for (const item of page.passages) delete item.legacy;
			return page;
		}
		// Early local previews used a single text citation. Preserve the original
		// string without inventing fields or rewriting anything in storage.
		if (!page || typeof page !== "object") return null;
		const { title, date, edition, passages } = page as Record<string, unknown>;
		if (
			!plain(title) ||
			!plain(date) ||
			!plain(edition) ||
			!Array.isArray(passages) ||
			!passages.length ||
			passages.length > 100
		)
			return null;
		if (
			!passages.every(
				(p) =>
					p &&
					plain(p.title) &&
					plain(p.body) &&
					plain(p.reference) &&
					!("references" in p),
			)
		)
			return null;
		return {
			title,
			date,
			edition,
			passages: passages.map((p) => ({
				title: p.title,
				body: p.body,
				legacy: p.reference,
				references: [],
			})),
		};
	} catch {
		return null;
	}
}
export function removePages(storage: Storage, keys: string[]) {
	for (const k of keys) if (k.startsWith(prefix)) storage.removeItem(k);
}
