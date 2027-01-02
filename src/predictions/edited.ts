/** Owner edits from the admin page: "cups-01/0/4" or "year/9/1" to the new text. Only changed lines are kept. */
export type Readings = Record<string, string>;

export function edited<Row extends readonly unknown[]>(row: Row, prefix: string, edits: Readings = {}) {
	return row.map((text, i) => edits[prefix + "/" + i] ?? text) as unknown as Row;
}
