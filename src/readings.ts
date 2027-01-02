import { askTopics } from "./catalog";
import { predictions } from "./predictions";
import { yearRows } from "./predictions/year";

// Labels for the texts of a row. Index 0 of every row is its tone, which stays fixed.
export const cardFields = [
	"พาดหัวของไพ่",
	...Object.values(askTopics),
	"ระวัง",
	"ควรทำ",
];
export const yearFields = ["พาดหัวของปี", "งาน", "เงิน", "ความรัก", "ระวัง", "ควรทำ"];

/** Every editable line as shipped, by the key used for owner edits. */
export const originals = new Map<string, string>();
for (const [id, pair] of Object.entries(predictions))
	for (const [side, row] of pair.entries()) keep(`${id}/${side}`, row);
for (const [v, row] of yearRows.entries()) keep(`year/${v + 1}`, row);

function keep(prefix: string, row: readonly (string | number)[]) {
	for (const [i, text] of row.entries()) if (i) originals.set(prefix + "/" + i, String(text));
}

// What the owner sees in the form instead of the short codes in the stored text.
const tokens: Record<string, string> = { "{d}": "{วันที่}", "{m}": "{ชื่อเดือน}" };
// A vowel or tone mark right after the match means a longer word, as in ตายัง or ศาลา.
const banned =
	/(?:ตาย|เสียชีวิต|ป่วย|โรค|ผ่าตัด|อุบัติเหตุ|คดี|ฟ้อง|ศาล|หุ้น|คริปโต|ลงทุน|หวย|ลอตเตอรี่|ตั้งครรภ์|ตั้งท้อง|นอกใจ|มีชู้|กิ๊ก)(?![ัา-ฺ็-๎])/;
// หุ้นส่วน is a partner, but หุ้นส่วนใหญ่ is most stocks.
const harmless = /โชคดี|มหาศาล|ตายตัว|ตายใจ|หุ้นส่วน(?!ใหญ่|มาก|น้อย)/g;

/** Why a line cannot be published, in words the owner can act on. Empty when it is fine. */
export function readingError(key: string, text: string) {
	const original = originals.get(key);
	if (original === undefined) return "ไม่พบช่องนี้ในชุดคำทำนาย";
	if (!text.trim()) return "ช่องนี้ว่างอยู่ เขียนคำทำนายหรือกลับไปใช้ข้อความเดิม";
	if (text.length > 240) return "ยาวเกินไป ให้ไม่เกิน 240 ตัวอักษร";
	const token = original.match(/\{[dm]\}/)?.[0];
	if (token && text.split(token).length !== 2)
		return `ต้องมี ${tokens[token]} หนึ่งแห่ง เว็บจะใส่ให้เอง`;
	const rest = token ? text.replace(token, "") : text;
	if (/[{}]/.test(rest))
		return token
			? `ใช้วงเล็บปีกกาได้เฉพาะ ${tokens[token]}`
			: "ช่องนี้ใส่วันที่หรือวงเล็บปีกกาไม่ได้";
	if (/[<>[\]*_`#|\\\n\r\u2028\u2029]|\/\/|[a-z0-9]\.[a-z]{2}|\.ไทย/i.test(rest))
		return "ใส่ได้เฉพาะข้อความธรรมดาบรรทัดเดียว ไม่มีลิงก์หรือเครื่องหมายจัดรูปแบบ";
	const word = text.replace(harmless, "").match(banned)?.[0];
	return word ? `มีคำว่า “${word}” ซึ่งเป็นเรื่องที่เว็บนี้ไม่ทำนาย` : "";
}

export function toForm(text: string) {
	return text.replaceAll("{d}", tokens["{d}"]).replaceAll("{m}", tokens["{m}"]);
}
export function fromForm(text: string) {
	return text.replaceAll(tokens["{d}"], "{d}").replaceAll(tokens["{m}"], "{m}");
}
