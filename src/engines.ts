import { Temporal } from "@js-temporal/polyfill";
import {
	calculateThaiHoroscope,
	getThaiAstrologyProvinceLocations,
} from "thai-astrology";
import { Solar } from "lunar-typescript";
import { Body, GeoVector, Ecliptic, SiderealTime } from "astronomy-engine";

export const provinces = getThaiAstrologyProvinceLocations();
export const signs = "เมษ พฤษภ เมถุน กรกฎ สิงห์ กันย์ ตุล พิจิก ธนู มังกร กุมภ์ มีน".split(
	" ",
);
export const days = "อาทิตย์ จันทร์ อังคาร พุธ พฤหัสบดี ศุกร์ เสาร์".split(" ");
export const stars = "อาทิตย์ จันทร์ อังคาร พุธ เสาร์ พฤหัสบดี ราหู ศุกร์".split(" ");
export type Profile = {
	date: string;
	era: "BE" | "CE";
	time: string;
	certainty: "exact" | "unknown" | "approx";
	zone: string;
	province: string;
	dawn: boolean;
	yun: "" | "0" | "1";
};
export function normalize(p: Profile, asOf: string) {
	if (!/^\d{4}-\d\d-\d\d$/.test(p.date))
		throw Error("กรอกวัน เดือน และปีเกิดให้ครบ");
	const [y, month, day] = p.date.split("-").map(Number);
	const year = y - (p.era === "BE" ? 543 : 0);
	const d = Temporal.PlainDate.from(
		{ year, month, day },
		{ overflow: "reject" },
	);
	const now = Temporal.PlainDate.from(asOf);
	if (year < 1901 || Temporal.PlainDate.compare(d, now) > 0)
		throw Error("ตรวจปีเกิดและ พ.ศ. หรือ ค.ศ. อีกครั้ง รับตั้งแต่ ค.ศ. 1901 ถึงวันนี้");
	if (!Intl.supportedValuesOf("timeZone").includes(p.zone) && p.zone !== "UTC")
		throw Error("เลือกเขตเวลาอีกครั้ง");
	const exact = p.certainty === "exact";
	if (p.certainty !== "unknown" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))
		throw Error("ระบุเวลา หรือเลือกไม่ทราบเวลาเกิด");
	const t = p.certainty === "unknown" ? null : Temporal.PlainTime.from(p.time);
	const zoned = t
		? d.toPlainDateTime(t).toZonedDateTime(p.zone, { disambiguation: "reject" })
		: null;
	const place = provinces.find((a) => a.provinceCode === p.province);
	if (p.province && (!place || p.zone !== "Asia/Bangkok"))
		throw Error("จังหวัดไทยใช้เวลาในประเทศไทย");
	const localDate =
		exact && p.dawn && t && t.hour < 6 ? d.subtract({ days: 1 }) : d;
	const years = d.until(now, { largestUnit: "year" }).years;
	const birthday = d.add({ years });
	const age =
		years +
		birthday.until(now).days / birthday.until(d.add({ years: years + 1 })).days;
	return {
		d,
		localDate,
		asOf: now,
		age,
		place,
		exact,
		time: exact ? t : null,
		instant: exact && zoned ? new Date(zoned.epochMilliseconds) : null,
		zone: p.zone,
		dayKnown: exact || !p.dawn,
	};
}
export type Birth = ReturnType<typeof normalize>;
export function thaiChart(
	d: Temporal.PlainDate,
	hour: number,
	minute: number,
	province?: string,
) {
	return calculateThaiHoroscope({
		date: { year: d.year, month: d.month, day: d.day, era: "CE" },
		time: { hour, minute },
		location: province ? { province } : undefined,
	});
}
const thaiPoints = (h: ReturnType<typeof thaiChart>, houses: boolean) =>
	Object.values(h.points)
		.filter((a) => houses || a.key !== "ascendant")
		.map((a) => ({
			name: a.nameThai,
			sign: a.sign,
			angle: a.degrees + "° " + a.minutes + "′",
			house: houses ? a.house : null,
			standard: "dignities" in a ? a.dignities.join(" ") : "",
		}));
function lunarLabel(
	l: NonNullable<ReturnType<typeof thaiChart>["calendar"]["thaiLunarDate"]>,
) {
	return (
		(l.phase === "waxing" ? "ขึ้น " : "แรม ") +
		l.day +
		" ค่ำ เดือน " +
		l.month +
		(l.secondEighthMonth ? " ครั้งที่สอง" : "")
	);
}
export function thai(b: Birth) {
	if (b.zone !== "Asia/Bangkok") throw Error("สุริยยาตร์รุ่นนี้รองรับเวลาประเทศไทย");
	const h = thaiChart(
		b.d,
		b.time?.hour ?? 0,
		b.time?.minute ?? 0,
		b.place?.provinceCode,
	);
	const boundaries = b.exact
		? []
		: [6, 12, 18, 23].map((hour) =>
				thaiPoints(
					thaiChart(b.d, hour, hour === 23 ? 59 : 0, b.place?.provinceCode),
					false,
				),
			);
	const timed = !!b.time && !!b.place;
	const t = thaiChart(b.asOf, 0, 0);
	return {
		points: b.exact
			? thaiPoints(h, timed)
			: thaiPoints(h, false)
					.filter(
						(x, i) =>
							x.name !== "จันทร์" &&
							boundaries.every((ps) => ps[i].sign === x.sign),
					)
					.map((x) => ({ ...x, angle: "", standard: "" })),
		houses: timed ? h.houses.map((a) => a.nameThai + " " + a.signNameThai) : [],
		taksa: b.exact
			? Object.entries(h.taksa)
					.slice(1, 9)
					.map(
						([_, v], i) =>
							["บริวาร", "อายุ", "เดช", "ศรี", "มูละ", "อุตสาหะ", "มนตรี", "กาลกิณี"][
								i
							] +
							" " +
							v,
					)
			: [],
		transit: thaiPoints(t, false),
		lunar: h.calendar.thaiLunarDate
			? lunarLabel(h.calendar.thaiLunarDate)
			: "ไม่พบวันที่ทางจันทรคติ",
	};
}
const mod = (v: number, n = 7) => ((v - 1) % n) + 1;
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export function bases(w: number, m: number, y: number) {
	const rows = [w, m, y].map((start) => seq(7).map((i) => mod(start + i)));
	rows.push(seq(7).map((i) => rows[0][i] + rows[1][i] + rows[2][i]));
	rows.push(rows[3].map((x) => mod(x)));
	for (let j = 4; j <= 5; j++) rows.push(rows[j].map((x) => mod(2 * x)));
	function rotate(column: number) {
		const v = mod(rows.slice(3).reduce((s, r) => s + r[column], 0)),
			last = rows[rows.length - 1];
		return seq(7).map((i) => last[(last.indexOf(v) + i) % 7]);
	}
	rows.push(rotate(0));
	rows.push(rotate(6).reverse());
	return rows;
}
export function graph(w: number, m: number, y: number) {
	return seq(12).map((i) =>
		mod((i < 7 ? mod(w + i) : 0) + mod(m + i, 12) + mod(y + i, 12), 12),
	);
}
export function periods(start: number, age: number) {
	const lengths = [6, 15, 8, 17, 10, 19, 12, 21];
	let a = Math.floor(age / 108) * 108;
	return seq(8).map((i) => {
		const k = (i + start) % 8,
			from = a;
		a += lengths[k];
		let sub = from;
		const minor = seq(8)
			.map((j) => {
				const id = (k + j) % 8;
				sub += (lengths[k] * lengths[id]) / 108;
				return { star: stars[id], end: sub };
			})
			.find((s) => s.end > age);
		return {
			from,
			to: a,
			star: stars[k],
			current: age >= from && age < a,
			minor: age >= from && age < a ? minor?.star : null,
		};
	});
}
// The optional graph boundary cannot change the Maha Taksa birth ruler.
// Every civil date spans at least two possible rulers.
function mahaCycle(b: Birth) {
	if (!b.time) return [];
	const hour = b.time.hour;
	const day = hour < 6 ? b.d.subtract({ days: 1 }) : b.d;
	const nightWednesday = day.dayOfWeek === 3 && (hour >= 18 || hour < 6);
	const start = nightWednesday ? 6 : [0, 1, 2, 3, 5, 7, 4][day.dayOfWeek % 7];
	return periods(start, b.age);
}
export function life(b: Birth) {
	if (!b.dayKnown) throw Error("ถ้าไม่ทราบเวลาเกิด ให้เลือกนับวันตามปฏิทิน");
	if (b.zone !== "Asia/Bangkok") throw Error("กราฟนี้ใช้ปฏิทินไทย");
	const d = b.localDate,
		w = (d.dayOfWeek % 7) + 1,
		l = thaiChart(d, 0, 0).calendar.thaiLunarDate;
	if (!l) throw Error("ไม่มีข้อมูลจันทรคติสำหรับวันนี้");
	// Lunar month five starts in March/April. Months 1 and 2 can also lie in December.
	const beforeFifth = d.month <= 5 && (l.month <= 4 || l.month >= 11);
	const y = mod(d.year - 1900 - Number(beforeFifth) + 1, 12);
	return {
		w,
		m: l.month,
		y,
		lunar: lunarLabel(l),
		rows: bases(w, l.month, y),
		values: graph(w, l.month, y),
		age: Math.floor(b.age),
		cycle: mahaCycle(b),
	};
}
export function pillars(d: Temporal.PlainDate, h: number, m: number) {
	return Solar.fromYmdHms(d.year, d.month, d.day, h, m, 0)
		.getLunar()
		.getEightChar();
}
export function bazi(b: Birth, yun: Profile["yun"]) {
	const e = pillars(b.d, b.time?.hour ?? 0, b.time?.minute ?? 0);
	const end = b.time ? e : pillars(b.d, 23, 59);
	const rows = [
		[
			e.getYear(),
			e.getYearWuXing(),
			e.getYearHideGan().join(" "),
			e.getYearShiShenGan(),
			e.getYearShiShenZhi().join(" "),
		],
		[
			e.getMonth(),
			e.getMonthWuXing(),
			e.getMonthHideGan().join(" "),
			e.getMonthShiShenGan(),
			e.getMonthShiShenZhi().join(" "),
		],
		[
			e.getDay(),
			e.getDayWuXing(),
			e.getDayHideGan().join(" "),
			"日主",
			e.getDayShiShenZhi().join(" "),
		],
		[
			e.getTime(),
			e.getTimeWuXing(),
			e.getTimeHideGan().join(" "),
			e.getTimeShiShenGan(),
			e.getTimeShiShenZhi().join(" "),
		],
	];
	return {
		rows: rows
			.slice(0, b.time ? 4 : 3)
			.map((r, i) =>
				r[0] === [end.getYear(), end.getMonth(), end.getDay(), end.getTime()][i]
					? r
					: [],
			),
		master: e.getDayGan(),
		luck:
			b.time && yun
				? e
						.getYun(yun === "1" ? 1 : 0)
						.getDaYun(9)
						.slice(1)
						.map((x) => x.getStartYear() + " " + x.getGanZhi())
				: [],
	};
}
const bodies = [
	Body.Sun,
	Body.Moon,
	Body.Mercury,
	Body.Venus,
	Body.Mars,
	Body.Jupiter,
	Body.Saturn,
	Body.Uranus,
	Body.Neptune,
	Body.Pluto,
];
export function positions(t: Date) {
	return bodies.map((body, i) => ({
		name: [
			"อาทิตย์",
			"จันทร์",
			"พุธ",
			"ศุกร์",
			"อังคาร",
			"พฤหัสบดี",
			"เสาร์",
			"ยูเรนัส",
			"เนปจูน",
			"พลูโต",
		][i],
		longitude: Ecliptic(GeoVector(body, t, true)).elon,
	}));
}
export function rising(t: Date, lat: number, lon: number) {
	const r = Math.PI / 180,
		theta = (SiderealTime(t) * 15 + lon) * r;
	const eps =
		(23.439291 - 0.0130042 * ((t.getTime() / 86400000 - 10957.5) / 36525)) * r;
	return (
		(Math.atan2(
			Math.cos(theta),
			-(Math.sin(theta) * Math.cos(eps) + Math.tan(lat * r) * Math.sin(eps)),
		) /
			r +
			360) %
		360
	);
}
export function western(b: Birth) {
	const at = (h: number) =>
		new Date(
			b.d.toZonedDateTime({
				timeZone: b.zone,
				plainTime: { hour: h, minute: h ? 59 : 0 },
			}).epochMilliseconds,
		);
	const asc =
		b.instant && b.place
			? rising(b.instant, b.place.latitude, b.place.longitude)
			: null;
	const end = b.instant ? [] : positions(at(23));
	const ps = positions(b.instant ?? at(0)).filter(
		(x, i) =>
			b.instant ||
			(i !== 1 &&
				Math.floor(x.longitude / 30) === Math.floor(end[i].longitude / 30)),
	);
	const aspects = b.instant
		? ps.flatMap((x, i) =>
				ps.slice(i + 1).flatMap((y) => {
					const v = Math.abs(x.longitude - y.longitude),
						a = [0, 60, 90, 120, 180].find(
							(n) => Math.abs(n - Math.min(v, 360 - v)) <= 3,
						);
					return a === undefined
						? []
						: [x.name + " กับ " + y.name + " " + a + "°"];
				}),
			)
		: [];
	if (asc !== null) ps.unshift({ name: "ลัคนา", longitude: asc });
	return {
		points: ps.map((x) => ({
			name: x.name,
			sign: Math.floor(x.longitude / 30),
			angle: b.instant ? (x.longitude % 30).toFixed(2) + "°" : "",
			house:
				asc === null
					? null
					: ((Math.floor(x.longitude / 30) - Math.floor(asc / 30) + 12) % 12) +
						1,
			standard: "",
		})),
		aspects,
		transit: positions(new Date(b.asOf.toString() + "T00:00:00+07:00")).map(
			(x) => x.name + " " + signs[Math.floor(x.longitude / 30)],
		),
	};
}
export function symbol(date: string, today: string) {
	return [...(date + today)].reduce(
		(s, c) => (s * 31 + c.charCodeAt(0)) % 10,
		1,
	);
}
