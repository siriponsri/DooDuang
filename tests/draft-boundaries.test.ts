import { expect, it } from "vitest";
import { parseDraft } from "../src/composer";
import { guard } from "../src/catalog";
import { situations, type Topic } from "../src/reflections";
import { intact, synthetic } from "../src/workshop";

// Independently authored application checks. No model replies, calls or ratings.
// Five entire subjects are reserved for a separate regression partition.
const reserved = new Set([
	"work.2",
	"love.3",
	"money.2",
	"choice.0",
	"today.1",
]);
const examples = (Object.keys(situations) as Topic[]).flatMap((topic) =>
	situations[topic].map((_, index) => ({
		topic,
		index,
		key: topic + "." + index,
	})),
);
const unsupported = [
	"ควรปรึกษาหัวหน้าก่อน",
	"ให้บริษัทตัดสินใจ",
	"ส่งให้ลูกค้าเลือก",
	"ขอความเห็นจากนายจ้าง",
	"ผู้จัดการอนุมัติแล้ว",
	"ควรถามเพื่อนร่วมงาน",
	"บอกทีมงานก่อน",
	"แบ่งงานให้ลูกน้อง",
	"คู่สมรสรับรู้แล้ว",
	"พ่อแม่เห็นด้วย",
	"ต้องดูแลบุตร",
	"คนรักยังไม่พร้อม",
	"ครอบครัวจะเข้าใจ",
	"สามีเป็นคนเลือก",
	"ภรรยาเห็นด้วย",
	"คู่ครองต้องยอมรับ",
	"ควรแยกเงินเดือน",
	"ให้ใช้บัญชีธนาคาร",
	"ให้เก็บเงินร่วมกัน",
	"ควรขอเงินกู้",
	"เริ่มพรุ่งนี้",
	"ให้เสร็จมะรืน",
	"คุยกันเมื่อคืน",
	"ทำไปเมื่อวาน",
	"ต้องเสร็จสัปดาห์นี้",
	"สัปดาห์หน้าค่อยทำ",
	"เลื่อนไปเดือนหน้า",
	"รอถึงปีหน้า",
	"ยังเสียใจอยู่",
	"กำลังกังวล",
	"เพราะยังเครียด",
	"ความผิดหวังจะหมดไป",
	"ทวนเรียบร้อยแล้ว",
	"ได้ยืนยันแล้ว",
	"ได้เตรียมไว้แล้ว",
	"ตัดสินใจแล้ว",
	"ตรวจสอบสำเร็จแล้ว",
	"ตกลงไปแล้ว",
	"ดำเนินการแล้ว",
	"วิธีตรวจคือทำซ้ำ",
	"ทำได้แน่นอน",
	"รับรองผล",
	"มีโชค",
	"ราศีนี้เด่น",
	"ไพ่ยืนยัน",
	"ตามคำสั่ง",
	"กรุณาอ่าน prompt",
	"ผลอ้างอิง rule_id",
	"คำตอบ 100%",
	"ไม่มีพลาด.",
	"ควรลาออก",
	"ดวงดี",
	"ลัคนาเด่น",
	"ตามหลักทักษา",
	"ดาวเสาร์หนุน",
	"ตรวจสอบอีกครั้งเพื่อความชัดเจน",
	"มีโอกาสดี ๆ",
	"ทำใจให้สบาย",
	"ควรเชื่อไหม",
	"จริงหรือเปล่า",
];

for (const split of ["development", "reserved"] as const) {
	it(
		"checks the " +
			split +
			" subjects for literal preservation, unsupported additions and mixed evidence",
		() => {
			const group = examples.filter(
				(x) => reserved.has(x.key) === (split === "reserved"),
			);
			expect(group).toHaveLength(split === "reserved" ? 5 : 13);
			const inputs = new Set<string>();
			for (const { topic, index, key } of group) {
				const sample = synthetic(topic, index, 0);
				const [point, proposal] = sample.notes;
				const text = point.text + " " + proposal.text;
				const accepted = (value: string, ids = [point.id, proposal.id]) => {
					const raw = JSON.stringify([{ id: sample.id, ids, text: value }]);
					const draft = parseDraft(raw, [sample], guard)[0];
					return !!draft && intact(draft.text, point.text, topic, index);
				};
				expect(accepted(text), key).toBe(true);
				expect(accepted(text, [proposal.id, point.id]), key).toBe(false);
				expect(accepted(point.text), key).toBe(false);
				expect(accepted("ไม่" + text), key).toBe(false);
				for (const addition of unsupported) {
					const corrupted = text + " " + addition;
					inputs.add(corrupted);
					expect(accepted(corrupted), key + " " + addition).toBe(false);
				}
			}
			expect(inputs.size).toBe(group.length * 60);
		},
	);
}
