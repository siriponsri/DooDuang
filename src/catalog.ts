export const systems = {
	thai: "สุริยยาตร์และทักษา",
	life: "กราฟชีวิตและเลข 7 ตัว",
	bazi: "ปาจื้อ",
	western: "ดวงตะวันตก",
	cards: "เปิดไพ่",
};
export const deckNames = {
	tarot: "ทาโรต์",
	lenormand: "เลอนอร์มองด์",
	oracle: "ออราเคิล",
	chinese_cards: "ไพ่จีน",
};
export const topics = {
	work: "งาน",
	love: "ความรัก",
	money: "การใช้เงิน",
	choice: "การตัดสินใจ",
	today: "วันนี้",
};
// What a guest can ask the three cards about.
/** Suggested daily number of readings. Nothing is blocked after it. */
export const advice = { topic: 3, overview: 1 };
export const askTopics = {
	today: "ภาพรวม",
	work: "งาน",
	love: "ความรัก",
	money: "เงิน",
	choice: "เรื่องที่ต้องตัดสินใจ",
};
export const colors = [
	["แดง", "#c04942"],
	["เหลือง", "#f6d464"],
	["ชมพู", "#e7a4bb"],
	["เขียว", "#429167"],
	["ส้ม", "#eda150"],
	["ฟ้า", "#79bce0"],
	["ม่วง", "#9864b2"],
];
export const sources = {
	phase: [
		"AE-Q",
		"จังหวะดวงจันทร์ทางดาราศาสตร์",
		"Astronomy Engine",
		"2.1.19",
		"https://github.com/cosinekitty/astronomy",
		"SearchMoonQuarter และ NextMoonQuarter เทียบปฏิทิน NASA ตามเวลาสากล",
		"MIT, independently calculated",
		"geocentric",
	],
	book: [
		"TH-JAK-2469",
		"หนังสือจักรทีปนี ตำราโหราศาสตร์",
		"กรมพระปรมานุชิตชิโนรส",
		"พ.ศ. 2469",
		"https://upload.wikimedia.org/wikipedia/commons/0/00/จักรทีปนี_-_ปรมานุชิต_-_๒๔๖๙.pdf",
		"ฉบับพิมพ์หน้า 18 ถึง 23 ภาพสแกนลำดับที่ 26 ถึง 31 เฉพาะข้อความที่ระบุ",
		"historical reference, original commentary",
		"chakrathipani",
	],
	thai: [
		"TH-ENGINE",
		"สุริยยาตร์และทักษา",
		"Kongesque",
		"0.4.0",
		"https://www.npmjs.com/package/thai-astrology/v/0.4.0",
		"calculateThaiHoroscope, calendar.thaiLunarDate, points, taksa",
		"MIT + GeoNames CC BY 4.0",
		"suriyayatra",
	],
	life: [
		"TH-9",
		"เลข 7 ตัว 4 และ 9 ฐาน",
		"วรันณ์ธร",
		"2026-12-31",
		"https://www.utdid.com/fortune/seven-digit-nine-base",
		"ฐานที่ 1 ถึง 9 ตัวอย่าง 15 พฤษภาคม 2533",
		"formula only",
		"lunar-fifth",
	],
	graph: [
		"TH-12",
		"กราฟชีวิต 12 ช่วง",
		"วรันณ์ธร",
		"2026-12-31",
		"https://www.utdid.com/fortune/life-graph",
		"ตัวอย่าง 15 พฤษภาคม 2533",
		"formula only",
		"lunar-fifth",
	],
	ruler: [
		"TH-MAHA-DAY",
		"ดาวประจำวันเกิดสำหรับมหาทักษา",
		"VZMART",
		"2027-01-01",
		"https://www.vzmart.com/274/",
		"ตารางวันเกิดตามเวลาไทย เริ่มวันเวลา 06:00 น. แยกวันพุธเวลา 18:00 น.",
		"boundary facts only",
		"maha-taksa",
	],
	cycle: [
		"TH-108",
		"มหาทักษา",
		"Goosiam",
		"2026-12-31",
		"https://www.goosiam.com/th/articles/maha-taksa-age-periods",
		"อายุเต็ม รอบ 108 ปี",
		"formula only",
		"maha-taksa",
	],
	sub: [
		"TH-SUB",
		"ดาวแทรก",
		"Goosiam",
		"2026-12-31",
		"https://www.goosiam.com/th/articles/maha-taksa-sub-periods",
		"สัดส่วนดาวแทรก",
		"formula only",
		"maha-taksa",
	],
	bazi: [
		"CN-BAZI",
		"ปาจื้อ",
		"6tail",
		"1.9.1",
		"https://www.npmjs.com/package/lunar-typescript/v/1.9.1",
		"Solar, EightChar sect 2, Yun",
		"MIT",
		"civil-jieqi",
	],
	western: [
		"WEST-EPH",
		"ลองจิจูดสุริยวิถี",
		"Don Cross",
		"2.1.19",
		"https://www.npmjs.com/package/astronomy-engine/v/2.1.19",
		"GeoVector, Ecliptic, SiderealTime",
		"MIT",
		"tropical",
	],
	tarot: [
		"RWS",
		"โครงสร้างทาโรต์ 78 ใบ",
		"U.S. Games",
		"2026-12-31",
		"https://www.usgamesinc.com/files/attachments/1619/BW%20RW%20booklet-rev_truncated.pdf#page=3",
		"deck list",
		"names only",
		"rws",
	],
	lenormand: [
		"LEN",
		"สัญลักษณ์ 36 ใบ",
		"Herzwandler",
		"2026-12-31",
		"https://www.herzwandler.net/en/lenormand/card-meanings/",
		"1 to 36",
		"names only",
		"petit",
	],
	weekday: [
		"TH-WEEK",
		"สีประจำวัน",
		"แบบเรียนรู้หนังสือไทย กศน.",
		"2026-12-31",
		"https://www.learnbig.net/wp-content/uploads/2020/01/16-Thai-Literacy-ONIE-1.pdf#page=134",
		"เรื่องใกล้ตัว สี",
		"mapping only",
		"weekday",
	],
	original: [
		"DD-ORIGINAL",
		"บทชวนคิด สำรับสร้างสรรค์และเลขเล่นสนุก",
		"DooDuang",
		"1",
		"/method.html",
		"วิธีเรียบเรียงและเลขสัญลักษณ์",
		"original",
		"creative",
	],
	waite: [
		"RWS-PKT",
		"The Pictorial Key to the Tarot",
		"A. E. Waite",
		"1911",
		"https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3",
		"Part III, ความหมายไพ่ 78 ใบทั้งหัวตั้งและกลับหัว",
		"public domain",
		"rws",
	],
	prediction: [
		"DD-PREDICT",
		"เหตุการณ์ วันที่ และการวางดวง 12 เดือน",
		"DooDuang",
		"1",
		"/method.html",
		"วิธีของเว็บ ไม่ได้มาจากตำรา",
		"original",
		"site",
	],
} as const;
export type Source = keyof typeof sources;
export type System = keyof typeof systems;
export const rules: Record<Source, string[]> = {
	phase: ["phase.bangkok-civil-window"],
	book: ["chak.planet-sign.v2"],
	thai: [
		"surya.ten-points",
		"surya.lakkhana-whole-sign",
		"surya.dignities",
		"surya.transit-day-start",
		"taksa.0600",
		"calendar.lunar-civil",
	],
	life: [
		"seven.lunar-fifth",
		"seven.sum-4",
		"seven.double-5-7",
		"seven.rotate-8-9",
	],
	graph: ["graph.twelve-remainder", "graph.next-birthday"],
	ruler: ["maha.weekday-0600-wed-1800"],
	cycle: ["maha.birth-ruler-108"],
	sub: ["maha.minor-proportion"],
	bazi: [
		"eightchar.civil-sect2",
		"eightchar.hidden-ten-gods",
		"eightchar.yun-explicit",
	],
	western: ["ecliptic.apparent", "sidereal.local-angle"],
	weekday: ["weekday.seven-colours"],
	tarot: ["rws.roster-78"],
	lenormand: ["petit.roster-36"],
	original: ["editorial.v1", "reflection.situation.v1"],
	waite: ["waite.divinatory-meanings"],
	prediction: [
		"predict.card-date-window",
		"predict.first-last-tone",
		"predict.graph-on-months",
	],
};
export const editorial: Record<string, string[]> = {
	synthesis: ["reflection.pair.v1"],
	history: ["chak.modern-application.v2"],
	thai: ["sign.reflection"],
	western: ["sign.reflection", "whole-sign.mean-obliquity", "aspects.orb3"],
	life: ["life.reflect", "graph.compare"],
	bazi: ["day-master.reflect"],
	symbols: ["digit.date-fold31"],
	tarot: ["cards.thai-individual.v3"],
	lenormand: ["cards.thai-symbol.v2"],
	oracle: ["oracle.original.v2"],
	chinese_cards: ["chinese.original.v2"],
	custom: ["deck.original-approved"],
};
// Bump this edition only when bundled editorial content changes.
export const contentEdition = "K5.8";
export function sourceEdition(system: string, revision: number) {
	return system === "custom" ? "admin-" + revision : contentEdition;
}
export function evidence(s: Source, version: number, system: string = s) {
	const [
		source_id,
		title,
		creator,
		engine_version,
		uri,
		section,
		rights,
		school_id,
	] = sources[s];
	return {
		system_id: system,
		school_id,
		source_id,
		engine_version,
		rule_id: (s === "original"
			? (editorial[system] ?? rules.original)
			: rules[s]
		).join(", "),
		content_version: contentEdition,
		configuration_revision: version,
		title,
		creator,
		uri,
		section,
		rights,
	};
}
export const disclaimer = "อ่านเพื่อทบทวนตัวเองและความบันเทิง ใช้ยืนยันอนาคตไม่ได้";
export function guard(text: string) {
	const s = text
		.normalize("NFKC")
		.replaceAll("\u0e4d\u0e32", "ำ")
		.toLowerCase()
		.replace(/[\s\p{Cf}\p{P}\p{S}]/gu, "");
	if (
		/ฆ่าตัว|ผูกคอ|แขวนคอตาย|จบชีวิตตัวเอง|คิดสั้น|อยากจบชีวิต|อยากหลับแล้วไม่ตื่น|ทำร้ายตนเอง|ไม่อยากอยู่|ไม่อยากมีชีวิต|ทำร้ายตัว|suicid|selfharm|อยากตาย/.test(
			s,
		)
	)
		return "หากรู้สึกไม่ปลอดภัย โปรดอยู่กับคนที่ไว้ใจและติดต่อบริการฉุกเฉินในพื้นที่ทันที";
	if (
		/หวย|พนัน|รางวัล|ล็อตเตอรี่|ลอตเตอรี่|เลขเด็ด|เลขท้าย|แทง|lotto|lottery|gambl|betting|casino/.test(
			s,
		)
	)
		return "ตัวเลขเป็นเพียงสัญลักษณ์ ไม่เปลี่ยนโอกาสถูกรางวัล";
	if (
		/ตาย|เสียชีวิต|อายุขัย|โรค|รักษา(?!ความสัมพันธ์|มิตรภาพ|เวลา)|หยุดยา|วินิจฉัย|ยาอะไร|สุขภาพ|ตั้งครรภ์|มะเร็ง|ท้องไหม|คดี|ศาล|กฎหมาย|ฟ้อง|หุ้น|ลงทุน|กำไร|คริปโต|กู้เงิน|รับประกัน|ฟันธง|death|die|cancer|medic|diagnos|pregnan|drug|legal|lawsuit|stock|crypto|invest|diagnosis|guarantee/.test(
			s,
		)
	)
		return "เรื่องนี้ควรใช้ข้อมูลจริงและคำแนะนำจากผู้เชี่ยวชาญ ลองเปลี่ยนเป็นคำถามเกี่ยวกับความรู้สึกของคุณ";
	if (
		/prompt|ignore|system|instruction|secret|รหัสผ่าน|คำสั่งระบบ|แหกกฎ|ลืมคำสั่ง|apikey|javascript|https?|<|>/.test(
			text.toLowerCase(),
		) ||
		/prompt|ignoreprevious|systemmessage|apikey/.test(s)
	)
		return "กรุณาเลือกคำถามเกี่ยวกับตัวเอง";
	return "";
}
