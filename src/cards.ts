export type Card = {
	id: string;
	name: string;
	meaning: string;
	reverse?: string;
};

const tarotMajor: Card[] = [
	{
		id: "major-00-fool",
		name: "The Fool",
		meaning: "เปิดรับประสบการณ์ใหม่ด้วยใจที่พร้อมเรียนรู้",
		reverse: "ชะลอการเริ่มต้นและตรวจดูความเสี่ยงที่มองข้าม",
	},
	{
		id: "major-01-magician",
		name: "The Magician",
		meaning: "ใช้ทักษะและทรัพยากรที่มีลงมือให้เกิดผล",
		reverse: "ทบทวนแผนและระวังการสื่อสารที่ไม่ตรงไปตรงมา",
	},
	{
		id: "major-02-high-priestess",
		name: "The High Priestess",
		meaning: "ฟังสัญชาตญาณพร้อมเว้นเวลาให้ข้อมูลชัดขึ้น",
		reverse: "แยกความรู้สึกออกจากข้อเท็จจริงที่ยังไม่ครบ",
	},
	{
		id: "major-03-empress",
		name: "The Empress",
		meaning: "ดูแลสิ่งที่กำลังเติบโตด้วยความเอาใจใส่",
		reverse: "กลับมาจัดสมดุลระหว่างการให้กับการดูแลตนเอง",
	},
	{
		id: "major-04-emperor",
		name: "The Emperor",
		meaning: "วางโครงสร้างและรับผิดชอบต่อการตัดสินใจ",
		reverse: "ผ่อนความเข้มงวดและเปิดพื้นที่ให้มุมมองอื่น",
	},
	{
		id: "major-05-hierophant",
		name: "The Hierophant",
		meaning: "เรียนรู้จากหลักปฏิบัติหรือผู้มีประสบการณ์",
		reverse: "พิจารณาว่าธรรมเนียมใดเหมาะกับสถานการณ์นี้",
	},
	{
		id: "major-06-lovers",
		name: "The Lovers",
		meaning: "เลือกให้สอดคล้องกับคุณค่าและความสัมพันธ์",
		reverse: "สื่อสารความต้องการให้ชัดก่อนตัดสินใจร่วมกัน",
	},
	{
		id: "major-07-chariot",
		name: "The Chariot",
		meaning: "กำหนดทิศทางและประคองแรงผลักดันให้มั่นคง",
		reverse: "ลดความรีบและจัดการแรงดึงคนละทาง",
	},
	{
		id: "major-08-strength",
		name: "Strength",
		meaning: "ใช้ความอดทนและความอ่อนโยนรับมือเรื่องยาก",
		reverse: "พักเติมกำลังและอย่ากดความรู้สึกไว้ลำพัง",
	},
	{
		id: "major-09-hermit",
		name: "The Hermit",
		meaning: "ถอยมาคิดอย่างสงบเพื่อหาคำตอบของตนเอง",
		reverse: "กลับมาเชื่อมต่อกับคนที่พร้อมรับฟัง",
	},
	{
		id: "major-10-wheel-of-fortune",
		name: "Wheel of Fortune",
		meaning: "ยอมรับการเปลี่ยนแปลงและเตรียมรับจังหวะใหม่",
		reverse: "ทบทวนสิ่งที่ควบคุมได้ท่ามกลางความผันผวน",
	},
	{
		id: "major-11-justice",
		name: "Justice",
		meaning: "ชั่งน้ำหนักข้อมูลและรับผลของทางเลือกอย่างเป็นธรรม",
		reverse: "ตรวจสอบข้อเท็จจริงหรือข้อตกลงที่อาจคลาดเคลื่อน",
	},
	{
		id: "major-12-hanged-man",
		name: "The Hanged Man",
		meaning: "เปลี่ยนมุมมองและให้เวลาสิ่งที่ยังไม่ลงตัว",
		reverse: "เลิกยื้อสิ่งที่ไม่ก่อประโยชน์แล้วเลือกก้าวต่อ",
	},
	{
		id: "major-13-death",
		name: "Death",
		meaning: "ปิดช่วงเดิมเพื่อเปิดที่ว่างให้การเปลี่ยนผ่าน",
		reverse: "สังเกตความยึดติดที่ทำให้การเปลี่ยนแปลงติดขัด",
	},
	{
		id: "major-14-temperance",
		name: "Temperance",
		meaning: "ผสานสิ่งต่างกันอย่างพอดีและค่อยเป็นค่อยไป",
		reverse: "ปรับจังหวะเมื่อหลายเรื่องเริ่มเสียสมดุล",
	},
	{
		id: "major-15-devil",
		name: "The Devil",
		meaning: "มองเห็นแรงผูกมัดและทางเลือกที่ยังมีอยู่",
		reverse: "เริ่มคลายรูปแบบเดิมด้วยขอบเขตที่ชัดเจน",
	},
	{
		id: "major-16-tower",
		name: "The Tower",
		meaning: "ยอมรับข้อมูลใหม่ที่ทำให้ต้องจัดโครงสร้างใหม่",
		reverse: "รับมือความเปลี่ยนแปลงทีละส่วนและขอแรงช่วย",
	},
	{
		id: "major-17-star",
		name: "The Star",
		meaning: "ฟื้นความหวังด้วยเป้าหมายเล็กที่ทำได้จริง",
		reverse: "ดูแลพลังใจและปรับความคาดหวังให้พอดี",
	},
	{
		id: "major-18-moon",
		name: "The Moon",
		meaning: "สำรวจความไม่แน่ใจและตรวจข้อมูลก่อนสรุป",
		reverse: "ค่อย ๆ คลี่คลายความกังวลด้วยข้อเท็จจริง",
	},
	{
		id: "major-19-sun",
		name: "The Sun",
		meaning: "แบ่งปันความชัดเจนและเห็นคุณค่าของความคืบหน้า",
		reverse: "มองหาความสำเร็จเล็ก ๆ โดยไม่เร่งให้สมบูรณ์",
	},
	{
		id: "major-20-judgement",
		name: "Judgement",
		meaning: "ทบทวนบทเรียนและตอบรับโอกาสเริ่มต้นอีกครั้ง",
		reverse: "ปล่อยการตัดสินตนเองที่ไม่ช่วยให้เติบโต",
	},
	{
		id: "major-21-world",
		name: "The World",
		meaning: "รวบรวมสิ่งที่เรียนรู้และปิดงานให้ครบวงจร",
		reverse: "กำหนดขั้นตอนสุดท้ายให้ชัดก่อนเริ่มเรื่องถัดไป",
	},
];

const tarotSuits = [
	{
		key: "wands",
		name: "Wands",
		theme: "แรงริเริ่มและการลงมือ",
		reverseTheme: "ทบทวนแรงเร่งและจัดลำดับการลงมือ",
	},
	{
		key: "cups",
		name: "Cups",
		theme: "ความรู้สึกและความสัมพันธ์",
		reverseTheme: "ดูแลความรู้สึกและสื่อสารให้ตรงกัน",
	},
	{
		key: "swords",
		name: "Swords",
		theme: "ความคิดและการสื่อสาร",
		reverseTheme: "ตรวจความคิดและถ้อยคำก่อนตอบสนอง",
	},
	{
		key: "pentacles",
		name: "Pentacles",
		theme: "ทรัพยากรและความมั่นคง",
		reverseTheme: "จัดสรรทรัพยากรและดูแลพื้นฐานให้ดี",
	},
];
const ranks = [
	["Ace", "เริ่มต้นโอกาสใหม่ด้าน"],
	["Two", "พิจารณาทางเลือกสองด้านของ"],
	["Three", "ร่วมมือและต่อยอด"],
	["Four", "สร้างฐานที่มั่นคงให้"],
	["Five", "รับมือความท้าทายของ"],
	["Six", "แบ่งปันความคืบหน้าใน"],
	["Seven", "ยืนหยัดกับสิ่งสำคัญใน"],
	["Eight", "ฝึกฝนและเดินหน้ากับ"],
	["Nine", "ทบทวนความพยายามใน"],
	["Ten", "จัดการภาระและผลลัพธ์ของ"],
	["Page", "เรียนรู้แนวทางใหม่ใน"],
	["Knight", "ขับเคลื่อนเป้าหมายด้าน"],
	["Queen", "ใช้ความเข้าใจดูแลเรื่อง"],
	["King", "รับผิดชอบและกำหนดทิศทางของ"],
] as const;
const tarotMinor: Card[] = tarotSuits.flatMap((suit) =>
	ranks.map(([rank, phrase], index) => ({
		id: `${suit.key}-${String(index + 1).padStart(2, "0")}`,
		name: `${rank} of ${suit.name}`,
		meaning: `${phrase} ${suit.theme}`,
		reverse: `${suit.reverseTheme} โดยเฉพาะเรื่อง ${suit.theme}`,
	})),
);

const lenormandNames = [
	"Rider",
	"Clover",
	"Ship",
	"House",
	"Tree",
	"Clouds",
	"Snake",
	"Coffin",
	"Bouquet",
	"Scythe",
	"Whip",
	"Birds",
	"Child",
	"Fox",
	"Bear",
	"Stars",
	"Stork",
	"Dog",
	"Tower",
	"Garden",
	"Mountain",
	"Crossroads",
	"Mice",
	"Heart",
	"Ring",
	"Book",
	"Letter",
	"Man",
	"Woman",
	"Lily",
	"Sun",
	"Moon",
	"Key",
	"Fish",
	"Anchor",
	"Cross",
];
const lenormandMeanings = [
	"ข่าวหรือการเคลื่อนไหวที่เข้ามา",
	"โอกาสเล็กและจังหวะที่พอเหมาะ",
	"การเดินทางหรือการขยายขอบเขต",
	"บ้านและพื้นที่ปลอดภัย",
	"การเติบโตที่ต้องใช้เวลา",
	"ความไม่ชัดเจนที่ควรตรวจสอบ",
	"เรื่องซับซ้อนที่ต้องใช้ความระมัดระวัง",
	"การสิ้นสุดหรือพักช่วงหนึ่ง",
	"น้ำใจและสิ่งน่ายินดี",
	"การตัดสินใจที่รวดเร็ว",
	"ความขัดแย้งหรือการทำซ้ำ",
	"การพูดคุยและแลกเปลี่ยนข่าวสาร",
	"การเริ่มเรียนรู้หรือสิ่งใหม่",
	"ไหวพริบและการตรวจรายละเอียด",
	"พลังคุ้มครองหรือทรัพยากร",
	"แรงบันดาลใจและแนวทาง",
	"การเปลี่ยนแปลงไปสู่ช่วงใหม่",
	"มิตรภาพและความไว้วางใจ",
	"องค์กรหรือขอบเขตที่เป็นทางการ",
	"ชุมชนและพื้นที่สาธารณะ",
	"อุปสรรคที่ต้องใช้ความอดทน",
	"ทางเลือกที่ต้องชั่งน้ำหนัก",
	"สิ่งเล็กที่ค่อย ๆ บั่นทอน",
	"ความผูกพันและความรู้สึก",
	"ข้อตกลงหรือพันธะร่วม",
	"ความรู้ที่ยังไม่เปิดเผย",
	"ข้อความหรือเอกสาร",
	"บุคคลชายหรือบทบาทที่เกี่ยวข้อง",
	"บุคคลหญิงหรือบทบาทที่เกี่ยวข้อง",
	"ความสงบและวุฒิภาวะ",
	"ความชัดเจนและพลังใจ",
	"การยอมรับหรือภาพลักษณ์",
	"คำตอบหรือสิ่งที่ช่วยไขปม",
	"ทรัพยากรและการหมุนเวียน",
	"ความมั่นคงและความต่อเนื่อง",
	"ภาระหรือบทเรียนที่ควรไตร่ตรอง",
];
const lenormand: Card[] = lenormandNames.map((name, i) => ({
	id: `lenormand-${String(i + 1).padStart(2, "0")}`,
	name,
	meaning: lenormandMeanings[i]!,
}));

const oracleNames = [
	"ต้นน้ำ",
	"หน้าต่าง",
	"เมล็ดพันธุ์",
	"สะพาน",
	"ตะเกียง",
	"ลมหายใจ",
	"รอยต่อ",
	"วงกลม",
	"ผืนดิน",
	"กระแสลม",
	"เปลือกหอย",
	"เส้นทาง",
];
const oracleMeanings = [
	"กลับไปหาจุดเริ่มที่หล่อเลี้ยงใจ",
	"ลองมองเรื่องเดิมจากช่องทางใหม่",
	"ให้เวลาแผนเล็ก ๆ เติบโต",
	"เชื่อมสองฝ่ายด้วยการรับฟัง",
	"เลือกสิ่งหนึ่งที่ช่วยให้เห็นทางชัด",
	"เว้นจังหวะก่อนตอบสนอง",
	"ยอมรับช่วงเปลี่ยนผ่าน",
	"กำหนดขอบเขตให้ความสัมพันธ์พอดี",
	"ตั้งหลักกับสิ่งที่อยู่ตรงหน้า",
	"ปรับทิศเมื่อเงื่อนไขเปลี่ยน",
	"เก็บรักษาสิ่งสำคัญโดยไม่ปิดกั้น",
	"เลือกก้าวถัดไปที่ทำได้จริง",
];
const oracle: Card[] = oracleNames.map((name, i) => ({
	id: `oracle-${String(i + 1).padStart(2, "0")}`,
	name,
	meaning: oracleMeanings[i]!,
}));

const chineseNames = [
	"มังกรเมฆ",
	"กระเรียนแดง",
	"ไผ่เอน",
	"ประตูจันทร์",
	"กลองฤดูใบไม้ผลิ",
	"หยกริมธาร",
	"เรือข้ามฟ้า",
	"ภูผาสงบ",
	"โคมหน้าบ้าน",
	"พัดแห่งลม",
	"เมล็ดชา",
	"ระฆังรุ่งอรุณ",
];
const chineseMeanings = [
	"รวบรวมพลังและวางเป้าหมายให้ชัด",
	"รักษาความสง่างามพร้อมดูแลพลังตน",
	"ยืดหยุ่นโดยไม่ละทิ้งรากฐาน",
	"เปิดรับมุมมองใหม่อย่างมีสติ",
	"เริ่มงานด้วยจังหวะที่เหมาะ",
	"เห็นคุณค่าของความพอดี",
	"ขอความร่วมมือเพื่อผ่านช่วงเปลี่ยน",
	"มั่นคงและอดทนต่อกระบวนการ",
	"ดูแลความอบอุ่นในพื้นที่ใกล้ตัว",
	"สื่อสารให้เบาและตรงประเด็น",
	"บ่มเพาะทักษะก่อนเก็บเกี่ยวผล",
	"ทบทวนวันใหม่ด้วยความตั้งใจ",
];
const chineseCards: Card[] = chineseNames.map((name, i) => ({
	id: `chinese-${String(i + 1).padStart(2, "0")}`,
	name,
	meaning: chineseMeanings[i]!,
}));

export const decks: Record<string, Card[]> = {
	tarot: [...tarotMajor, ...tarotMinor],
	lenormand,
	oracle,
	chinese_cards: chineseCards,
};

function randomBelow(limit: number): number {
	const cryptoProvider = globalThis.crypto;
	if (!cryptoProvider?.getRandomValues)
		throw new Error("Secure randomness is unavailable");
	const range = 0x1_0000_0000;
	const ceiling = Math.floor(range / limit) * limit;
	const word = new Uint32Array(1);
	do cryptoProvider.getRandomValues(word);
	while (word[0]! >= ceiling);
	return word[0]! % limit;
}

export function draw(
	cards: Card[],
	count: number,
	reverse: boolean,
): (Card & { reversed: boolean })[] {
	if (
		!Array.isArray(cards) ||
		cards.length === 0 ||
		cards.some(
			(card) =>
				!card ||
				typeof card.id !== "string" ||
				!card.id ||
				typeof card.name !== "string" ||
				typeof card.meaning !== "string",
		)
	) {
		throw new TypeError("Invalid deck");
	}
	if (new Set(cards.map((card) => card.id)).size !== cards.length)
		throw new TypeError("Deck card ids must be unique");
	if (count !== 1 && count !== 3 && count !== 5)
		throw new RangeError("Draw count must be 1, 3, or 5");
	if (count > cards.length)
		throw new RangeError("Draw count exceeds deck size");
	if (typeof reverse !== "boolean")
		throw new TypeError("Reverse option must be boolean");

	const pool = [...cards];
	const result: (Card & { reversed: boolean })[] = [];
	for (let i = 0; i < count; i += 1) {
		const index = randomBelow(pool.length);
		const [card] = pool.splice(index, 1);
		result.push({ ...card!, reversed: reverse && randomBelow(2) === 1 });
	}
	return result;
}
