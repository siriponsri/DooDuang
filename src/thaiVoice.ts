// Surface rules only. A person still checks the facts and voice of every model draft.
export function fitsVoice(paragraph: string) {
	const text = paragraph.trim();
	return (
		Boolean(text) &&
		!/[.。]$|[—–·•]|ทำการ|มีความจำเป็นที่จะต้อง|เกิดการเปลี่ยนแปลงในด้าน|ได้รับความสำเร็จ|ถูกทดสอบโดย|พลังงานจักรวาล|จงโอบรับ|ประตูบานใหม่กำลังเปิด|โอกาสอันยิ่งใหญ่|จงเชื่อมั่น|กล่าวโดยสรุป|วิธีตรวจคือ|เจ้าชะตา|^(?:ไพ่ใบนี้หมายถึง|ตามหลักโหราศาสตร์)|ถ้า[ัิีุู]|(สั้น|เล็ก|ซ้ำ|เงียบ|คร่าว)\1/u.test(
			text,
		) &&
		(text.match(/ซึ่ง|โดย(?!สาร)|ทั้งนี้|อย่างไรก็ตาม|ดังนั้น/g) ?? []).length <= 1 &&
		!(text.includes("เรา") && /คุณ(?!ค่า|ภาพ|สมบัติ)/.test(text)) &&
		!text.includes("เธอ")
	);
}
