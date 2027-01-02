export const months =
	"มกราคม กุมภาพันธ์ มีนาคม เมษายน พฤษภาคม มิถุนายน กรกฎาคม สิงหาคม กันยายน ตุลาคม พฤศจิกายน ธันวาคม".split(
		" ",
	);
export function parsePaste(value: string) {
	const m = value.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
	return m
		? [m[3], m[2].padStart(2, "0"), m[1].padStart(2, "0")].join("-")
		: null;
}
export function dateInfo(
	day: string,
	month: string,
	year: string,
	era: "BE" | "CE",
) {
	const y = Number(year) - (era === "BE" ? 543 : 0),
		m = Number(month),
		d = Number(day);
	const suggestCE =
		year.length === 4 &&
		era === "BE" &&
		Number(year) >= 1901 &&
		Number(year) <= new Date().getFullYear();
	if (year.length === 4 && (y < 1901 || y > new Date().getFullYear()))
		return { message: "ตรวจปีเกิดและศักราชอีกครั้ง", suggestCE };
	if (!d || !m || year.length !== 4) return { message: "", suggestCE: false };
	const date = new Date(Date.UTC(y, m - 1, d));
	if (
		date.getUTCFullYear() !== y ||
		date.getUTCMonth() !== m - 1 ||
		date.getUTCDate() !== d ||
		date > new Date()
	)
		return { message: "วันที่นี้ไม่มีในปฏิทินหรือยังมาไม่ถึง", suggestCE: false };
	return {
		message: date
			.toLocaleDateString("th-TH", {
				weekday: "long",
				day: "numeric",
				month: "long",
				year: "numeric",
				timeZone: "UTC",
			})
			.replace("วัน", "วัน"),
		suggestCE: false,
	};
}
