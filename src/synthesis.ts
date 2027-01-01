import { angles } from "./reflections";
import type { retrieve } from "./reflections";

type Note = ReturnType<typeof retrieve>["notes"][number];
// A pair is an editorial comparison of the two actual notes. Never infer
// agreement from sign numbers, a majority vote or a missing placement.
type Pair = readonly [string, "balance" | "agree", string, string, string];
export const pairs: readonly Pair[] = [
	[
		"trial-rest",
		"balance",
		"western.0",
		"life.1",
		"ถ้าจะลองวิธีใหม่ ควรกำหนดเวลาพักไว้ก่อน แล้วทดลองเฉพาะส่วนที่ทำเสร็จได้ในเวลาที่เหลือ",
	],
	[
		"trial-keep",
		"balance",
		"western.0",
		"thai.1",
		"ควรเก็บวิธีเดิมไว้เทียบ แล้วลองเปลี่ยนเพียงจุดเดียว ถ้าผลแย่ลงจะกลับไปใช้วิธีเดิมได้ทันที",
	],
	[
		"trial-watch",
		"balance",
		"western.0",
		"bazi.9",
		"ก่อนลองวิธีใหม่ ควรจดผลที่ได้จากวิธีเดิมไว้ แล้วดูว่าส่วนที่เปลี่ยนช่วยให้ดีขึ้นจริงหรือไม่",
	],
	[
		"start-check",
		"balance",
		"thai.0",
		"life.5",
		"เริ่มได้เฉพาะส่วนที่ตัดสินใจเองและแก้กลับได้ ส่วนที่ผูกมัดควรรอให้ได้ข้อมูลอีกด้านก่อน",
	],
	[
		"detail-priority",
		"balance",
		"western.5",
		"bazi.3",
		"ควรตรวจรายละเอียดที่ผิดแล้วกระทบผลลัพธ์ก่อน ส่วนที่แก้ทีหลังได้ให้รอจนงานหลักเสร็จ",
	],
	[
		"limits-consensus",
		"balance",
		"thai.6",
		"bazi.6",
		"ก่อนหาข้อตกลง ควรบอกให้ชัดว่าข้อไหนเปลี่ยนได้และข้อไหนรับไม่ได้ อย่าเพิ่งตกลงถ้ายังขัดกับขอบเขตที่วางไว้",
	],
	[
		"pace",
		"balance",
		"thai.9",
		"life.1",
		"ควรกันเวลาพักไว้ก่อน แล้วกำหนดเป้าหมายที่ทำได้แม้ในวันที่มีเวลาน้อย",
	],
	[
		"options-focus",
		"balance",
		"life.3",
		"bazi.8",
		"คิดทางเลือกได้หลายทาง แต่ควรลองทีละทาง จึงจะแยกได้ว่าวิธีไหนได้ผล",
	],
	[
		"help-own",
		"balance",
		"thai.0",
		"life.2",
		"แยกส่วนที่ตัดสินใจเองได้ออกจากส่วนที่ต้องขอความช่วยเหลือ แล้วเริ่มจากส่วนแรก",
	],
	[
		"share-wait",
		"balance",
		"western.11",
		"bazi.2",
		"ถ้ายังไม่พร้อมตอบ ควรร่างสิ่งที่ตั้งใจจะบอกไว้ก่อน อ่านอีกครั้งให้แน่ใจว่าตรงความหมายแล้วจึงส่ง",
	],
	[
		"discuss",
		"agree",
		"thai.2",
		"western.2",
		"ควรขอความเห็นจากคนที่ไว้ใจและกล้าเห็นต่าง แล้วถามว่าเขาใช้ข้อมูลข้อไหนประกอบการตัดสินใจ",
	],
	[
		"compare-sources",
		"agree",
		"thai.2",
		"life.5",
		"ควรฟังเหตุผลของคนที่เห็นต่าง แล้วตรวจข้อเท็จจริงที่ทั้งสองฝ่ายเข้าใจไม่ตรงกันก่อนสรุป",
	],
	[
		"invite",
		"agree",
		"thai.10",
		"western.10",
		"ควรชวนคนที่มีเป้าหมายเดียวกันเสนอทางเลือกคนละวิธี แล้วค่อยเทียบข้อจำกัดของแต่ละวิธี",
	],
	[
		"invite-new",
		"agree",
		"life.9",
		"western.10",
		"ควรให้แต่ละคนเสนอวิธีของตัวเองก่อนฟังคำตอบของคนอื่น จะได้เห็นทางเลือกที่ต่างกันจริง",
	],
	[
		"common-goal",
		"agree",
		"thai.10",
		"life.9",
		"ลองให้คนที่ต้องการผลลัพธ์เดียวกันเสนอวิธีที่ต่างออกไป แล้วถามว่าแต่ละวิธีต้องอาศัยอะไรบ้าง",
	],
	[
		"terms",
		"agree",
		"thai.7",
		"western.7",
		"ก่อนผูกมัด ควรถามให้ชัดว่าถ้าเปลี่ยนใจจะยกเลิกได้เมื่อไร และยังต้องรับผิดชอบอะไรบ้าง",
	],
	[
		"details",
		"agree",
		"thai.7",
		"bazi.3",
		"ควรถามถึงข้อยกเว้นที่ยังไม่ได้พูดถึง โดยเฉพาะข้อที่อาจทำให้ตัดสินใจต่างไปจากเดิม",
	],
	[
		"boundaries",
		"agree",
		"western.6",
		"bazi.6",
		"ควรบอกขอบเขตของตัวเองก่อนตอบตกลง หากต้องยอมในเรื่องที่รับไม่ได้ ให้ขอคุยข้อนั้นใหม่",
	],
	[
		"show",
		"agree",
		"thai.4",
		"western.4",
		"เลือกผลงานหนึ่งชิ้นที่อยากให้คนเห็น แล้วอธิบายว่าทำส่วนไหนเองและเกิดผลอย่างไร",
	],
	[
		"explain",
		"agree",
		"western.4",
		"bazi.2",
		"เมื่อต้องเล่าผลงาน ควรเริ่มจากสิ่งที่ตั้งใจทำ แล้วชี้ผลที่คนฟังตรวจสอบได้",
	],
	[
		"pause",
		"agree",
		"thai.11",
		"western.11",
		"ถ้าเรื่องที่ต้องตอบทำให้เหนื่อยใจ ควรเว้นช่วงก่อน แล้วกลับมาอ่านคำตอบอีกครั้งก่อนส่ง",
	],
	[
		"rest",
		"agree",
		"thai.11",
		"life.1",
		"ถ้ายังไม่มีเวลาพัก ไม่ควรรับภาระเพิ่มจนกว่าจะจัดเวลาได้",
	],
	[
		"lasting",
		"agree",
		"thai.9",
		"bazi.0",
		"ควรเริ่มจากเป้าหมายระยะยาว แล้วเลือกสิ่งเล็กที่สุดที่ทำต่อได้แม้ในวันที่ยุ่ง",
	],
	[
		"retry",
		"agree",
		"western.0",
		"bazi.1",
		"ควรคงเป้าหมายเดิมไว้ แล้วเปลี่ยนวิธีทีละอย่างในขอบเขตเล็ก ๆ เพื่อดูว่าผลต่างจากเดิมตรงไหน",
	],
	[
		"schedule",
		"agree",
		"western.9",
		"bazi.9",
		"ควรกำหนดวันทบทวนไว้ล่วงหน้า แล้วจดสิ่งที่เปลี่ยนไปก่อนถึงวันนั้น จะได้มีข้อมูลไว้เทียบ",
	],
	[
		"quality",
		"agree",
		"western.9",
		"bazi.7",
		"ก่อนถึงวันทบทวน ควรระบุว่าจะใช้ผลงานส่วนใดวัดความคืบหน้า และผลแบบไหนถือว่าใช้ได้",
	],
	[
		"keep",
		"agree",
		"thai.1",
		"life.8",
		"ควรแยกส่วนที่ยังทำซ้ำแล้วได้ผลดีไว้ก่อน เลือกปรับเฉพาะส่วนที่ยังมีปัญหา",
	],
	[
		"explore",
		"agree",
		"western.8",
		"bazi.8",
		"ลองหาวิธีไปถึงเป้าหมายเดิมจากมุมที่ยังไม่ได้พิจารณา แล้วเทียบสิ่งที่ต้องแลกกับวิธีแรก",
	],
];
export function synthesize(notes: Note[], exact: boolean) {
	if (!exact) return [];
	const byID = new Map<string, Note>();
	for (const n of notes) {
		const index = Number(n.id.split(".")[1]);
		if (
			n.id !== n.system + "." + index ||
			!Number.isInteger(index) ||
			angles[n.system]?.[index - Number(n.system === "life")] !== n.text
		)
			continue;
		byID.set(n.id, n);
	}
	const used = new Set<string>();
	return pairs.flatMap(([key, kind, left, right, text]) => {
		const a = byID.get(left),
			b = byID.get(right);
		if (
			!a ||
			!b ||
			a.system === b.system ||
			used.has(a.system) ||
			used.has(b.system)
		)
			return [];
		used.add(a.system);
		used.add(b.system);
		return [{ id: "pair." + key, kind, text, notes: [a, b] }];
	});
}
