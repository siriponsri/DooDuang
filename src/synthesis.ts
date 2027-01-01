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
		"listen-ask",
		"balance",
		"thai.2",
		"western.3",
		"ควรฟังคนที่เห็นต่างในที่ที่พูดกันได้ตรง ๆ ฟังเหตุผลของเขาก่อน แล้วบอกให้ชัดว่าตัวเองต้องการอะไร",
	],
	[
		"care-needs",
		"balance",
		"thai.3",
		"western.3",
		"ควรเผื่อเวลาให้คนที่ห่วงและเลือกช่วงที่พูดกันได้ตรง ๆ ใช้เวลานั้นบอกสิ่งที่ตัวเองต้องการด้วย",
	],
	[
		"show-priority",
		"balance",
		"thai.4",
		"western.5",
		"ถ้าจะเล่าผลงาน ควรเลือกก่อนว่าอยากให้ใครเห็นอะไร เล่าเฉพาะส่วนที่จำเป็นต่อความเข้าใจของคนนั้น แล้วค่อยลงรายละเอียด",
	],
	[
		"fix-limits",
		"balance",
		"thai.5",
		"western.6",
		"ก่อนปรับตามอีกฝ่าย ควรดูทีละข้อว่ายอมได้แค่ไหน แล้วเลือกแก้จุดที่ติดขัดทีละเรื่อง",
	],
	[
		"agree-limits",
		"balance",
		"thai.6",
		"western.6",
		"ก่อนตกลง ควรดูว่าตัวเองยอมตามอีกฝ่ายไปแค่ไหน ถ้าข้อไหนยังรับไม่ได้ ให้หาทางที่ทั้งคู่ยอมรับได้ก่อน",
	],
	[
		"agree-exit",
		"balance",
		"thai.6",
		"western.7",
		"ข้อที่เปลี่ยนใจทีหลังยากควรทบทวนด้วยกันก่อนตกลง ถ้ายังมีฝ่ายใดรับไม่ได้ อย่าเพิ่งผูกมัดตัวเอง",
	],
	[
		"small-group",
		"balance",
		"thai.9",
		"western.10",
		"ถ้าชวนกันคิดหลายทาง ให้เทียบว่าแต่ละทางต้องทำอะไรบ้าง แล้วเลือกทางที่ทำต่อได้แม้ในวันที่ยุ่ง",
	],
	[
		"group-pause",
		"balance",
		"thai.10",
		"western.11",
		"ควรฟังความเห็นของคนที่มีเป้าหมายคล้ายกัน แล้วให้เวลาตัวเองคิดก่อนตอบ ไม่ต้องตัดสินใจระหว่างที่คุยกัน",
	],
	[
		"pause-trial",
		"balance",
		"thai.11",
		"western.0",
		"ถ้าเรื่องไหนกินแรงใจ ควรเว้นระยะก่อน ถ้าจะลองวิธีใหม่ ให้เริ่มจากส่วนเล็ก ๆ",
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
		"ก่อนสรุป ควรฟังเหตุผลของคนที่มองต่างออกไป แล้วหาข้อมูลมุมที่ยังขาด",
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
		"ถ้าต้องตัดสินใจร่วมกัน ควรเปิดให้แต่ละคนเสนอวิธีใหม่ แล้วช่วยกันเลือกว่าจะนำแนวคิดไหนมารวมกัน",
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
		"ควรถามให้ชัดว่ามีเงื่อนไขอะไรบ้าง แล้วตรวจรายละเอียดทีละข้อ โดยเฉพาะข้อที่มองข้ามได้ง่าย",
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
		"ถ้าจะเล่าเรื่องที่ภูมิใจ ควรบอกก่อนว่าตั้งใจทำอะไร แล้วเล่าให้เห็นภาพว่าทำอย่างไร",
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
		"ถ้าเรื่องไหนทำให้เหนื่อยใจ ควรเว้นระยะจากเรื่องนั้นและกันเวลาพักไว้ก่อนรับภาระเพิ่ม",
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
	[
		"own-trial",
		"agree",
		"thai.0",
		"western.0",
		"ควรลองวิธีใหม่กับเรื่องเล็ก ๆ ที่ตัดสินใจเองได้ เลือกเปลี่ยนเพียงจุดเดียวก่อน",
	],
	[
		"own-time",
		"agree",
		"thai.0",
		"western.1",
		"ถ้าอยากทำเรื่องไหนต่อเนื่อง ให้เริ่มจากส่วนที่ตัดสินใจเองได้ แล้วกันเวลาไว้ทำส่วนนั้น",
	],
	[
		"keep-time",
		"agree",
		"thai.1",
		"western.1",
		"ก่อนเปลี่ยนอะไร ควรกันเวลาให้สิ่งที่ยังมีค่าและอยากทำต่อ ดูให้ชัดว่าส่วนไหนควรเก็บไว้",
	],
	[
		"keep-talk",
		"agree",
		"thai.1",
		"western.2",
		"ถ้าจะปรึกษาคนที่ไว้ใจ ให้เล่าทั้งปัญหาและข้อดีที่อยากเก็บไว้ จะได้พิจารณาสองส่วนนี้ก่อนเปลี่ยนวิธี",
	],
	[
		"care-share",
		"agree",
		"thai.3",
		"western.4",
		"ถ้าอยากเล่าเรื่องที่ภูมิใจให้คนที่ห่วงฟัง ควรเผื่อเวลาอธิบายว่าเรื่องนั้นสำคัญกับตัวเองอย่างไร",
	],
	[
		"fix-priority",
		"agree",
		"thai.5",
		"western.5",
		"ควรแก้สิ่งที่ขวางงานจำเป็นก่อน เลือกจุดที่ติดขัดมาแก้ทีละขั้น ส่วนรายละเอียดที่รอได้ให้เก็บไว้ทีหลัง",
	],
	[
		"terms-option",
		"agree",
		"thai.7",
		"western.8",
		"ถ้าต้องพิจารณาเงื่อนไข ลองมองจากอีกมุมแล้วถามเจาะจงถึงข้อที่คนมักมองข้าม",
	],
	[
		"learn-try",
		"agree",
		"thai.8",
		"western.8",
		"ถ้าต้องเลือกว่าจะเรียนรู้อะไรต่อ ลองเริ่มจากมุมที่ยังไม่เคยสำรวจ แล้วดูว่าได้ข้อคิดอะไรเพิ่ม",
	],
	[
		"learn-review",
		"agree",
		"thai.8",
		"western.9",
		"ควรเลือกทางที่ได้เรียนรู้แล้วนัดวันทบทวนไว้ ถึงวันนั้นให้ดูว่าเข้าใจอะไรเพิ่มขึ้นบ้าง",
	],
	[
		"small-review",
		"agree",
		"thai.9",
		"western.9",
		"ควรตั้งเป้าที่ทำต่อได้แม้ในวันยุ่ง แล้วกำหนดวันทบทวนว่าที่ผ่านมาทำได้ต่อเนื่องแค่ไหน",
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
	const eligible = pairs.flatMap(([key, kind, left, right, text]) => {
		const a = byID.get(left),
			b = byID.get(right);
		if (!a || !b || a.system === b.system) return [];
		return [{ id: "pair." + key, kind, text, notes: [a, b] }];
	});
	if (eligible.length < 2) return eligible;

	// Four systems give at most two disjoint comparisons. Keep registered order
	// on ties. Two Sun signs are interpretations of a single input.
	type Selection = typeof eligible;
	const sharedSun = (group: Selection) =>
		group.some((m) =>
			m.notes.every((n) => n.system === "thai" || n.system === "western"),
		);
	const tradeoffs = (group: Selection) =>
		group.filter((m) => m.kind === "balance").length;
	let best: Selection = [];
	function consider(group: Selection) {
		const delta = tradeoffs(group) - tradeoffs(best);
		if (
			delta > 0 ||
			(delta === 0 &&
				(group.length > best.length ||
					(group.length === best.length &&
						sharedSun(best) &&
						!sharedSun(group))))
		)
			best = group;
	}
	for (const [i, a] of eligible.entries()) {
		consider([a]);
		for (const b of eligible.slice(i + 1)) {
			if (a.notes.some((n) => b.notes.some((m) => m.system === n.system)))
				continue;
			consider([a, b]);
		}
	}
	return best;
}
