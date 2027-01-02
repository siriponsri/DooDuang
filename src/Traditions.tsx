import { Evidence } from "./Evidence";
import { Wheel, Graph } from "./charts";
import { Guide } from "./Story";
import { signs } from "./engines";
import { sources, systems, colors, evidence, contentEdition, type Source } from "./catalog";
import type { Chart } from "./reading";
import type { RequestData } from "./config";
import type { Receipt } from "./client";

export function lifeSources(g: NonNullable<Chart["gr"]>): Source[] {
	return g.cycle.length
		? ["thai", "life", "graph", "ruler", "cycle", "sub"]
		: ["thai", "life", "graph"];
}
const prompts = [
	"มีเรื่องไหนที่คุณอยากเริ่มเอง",
	"อะไรที่อยากรักษาไว้",
	"มีใครที่คุณอยากแลกเปลี่ยนความคิดด้วย",
	"ตรงไหนที่ทำให้คุณรู้สึกปลอดภัย",
	"คุณอยากให้ใครเห็นผลงานชิ้นไหน",
	"ขั้นตอนไหนที่ทำให้ง่ายขึ้นได้",
	"จะปรับข้อตกลงอย่างไรให้ทั้งสองฝ่ายสบายใจ",
	"เรื่องไหนที่คุณยังอยากเข้าใจให้ลึกขึ้น",
	"ถ้ามองไกลออกไป คุณอยากไปทางไหน",
	"เป้าหมายไหนที่ค่อย ๆ ทำได้ทุกวัน",
	"ใครช่วยให้คุณเห็นทางเลือกใหม่ได้บ้าง",
	"คุณอยากพักจากเรื่องอะไรสักครู่",
];

export function ThaiSection({ c, q, v }: { c: Chart; q: RequestData; v: number }) {
	const a = q.facts.thai;
	return (
		<>
			{c.th && (
				<section id="thai">
					<h2>{systems.thai}</h2>
					<p>
						{a === undefined
							? "วันเปลี่ยนราศี จึงเว้นราศีอาทิตย์"
							: "อาทิตย์ในราศี" + signs[a] + " ลองถามตัวเองว่า" + prompts[a]}
					</p>
					<Wheel points={c.th.points} />
					<details>
						<summary>ภพ ทักษา และดาวจร</summary>
						<p>{c.th.lunar}</p>
						<p>{c.th.houses.join(" / ")}</p>
						<p>ทักษาตัดวันที่ 06:00 น. {c.th.taksa.join(" / ") || "ยังระบุไม่ได้"}</p>
						<p>ดาวจรต้นวันตามเวลาไทย</p>
						{c.th.transit.map((x) => (
							<div key={x.name}>
								{x.name} {signs[x.sign]} {x.angle}
							</div>
						))}
					</details>
					{c.moon && (
						<details>
							<summary>ดวงจันทร์ช่วงวันเกิด</summary>
							<p>
								ปฏิทินไทยระบุว่า{c.th.lunar}{" "}
								ส่วนด้านล่างแสดงวันที่ดวงจันทร์เปลี่ยนระยะตามเวลาประเทศไทย
								วันเพ็ญตามปฏิทินกับเวลาที่ดวงจันทร์เต็มดวงอาจต่างกันได้
							</p>
							{[c.moon.before, c.moon.today, c.moon.after].map(
								(x) =>
									x && (
										<p key={x.id}>
											{x.name} วันที่ {x.date}
											{x === c.moon?.today ? " ตรงกับวันเกิด" : ""}
											<br />
										</p>
									),
							)}
							<details>
								<summary>รหัสอ้างอิงปฏิทิน</summary>
								<p>
									{[c.moon.before, c.moon.today, c.moon.after]
										.map((x) => x?.id)
										.filter(Boolean)
										.join(" / ")}
								</p>
							</details>
							<Evidence ids={["phase"]} v={v} system="astronomy" />
						</details>
					)}
					{c.folios?.length > 0 && (
						<details>
							<summary>อ่านคู่กับตำราจักรทีปนี</summary>
							<p>
								หนังสือฉบับ พ.ศ. 2469 กล่าวถึงดาวในราศีเหล่านี้
								เราใช้ผังที่คำนวณในปัจจุบันค้นข้อความที่ตรงกัน
								ยังยืนยันไม่ได้ว่าผู้แต่งใช้วิธีคำนวณเดียวกัน ข้อความต่อไปนี้สรุปความเชื่อในยุคนั้น
								ส่วนคำแนะนำเป็นงานเขียนร่วมสมัยของ DooDuang
							</p>
							{c.folios.map((x) => (
								<div key={x.id}>
									<h3>
										{x.name}ในราศี{signs[x.sign]}
									</h3>
									<p>{x.gloss}</p>
									<p>
										<b>คำแนะนำจาก DooDuang</b> {x.reflection}
									</p>
									<details>
										<summary>ตำแหน่งข้อความในเล่ม</summary>
										<p>
											<a
												href={sources.book[4] + "#page=" + x.scan}
												target="_blank"
												rel="noopener noreferrer"
											>
												เปิดต้นฉบับหน้า {x.page} ในไฟล์ PDF
											</a>{" "}
											ย่อหน้าที่ {x.paragraph} นับเฉพาะราศี{signs[x.sign]}ในหน้านี้
										</p>
										<small>
											ตำรา {sources.book[0]} / history / chakrathipani /{" "}
											{evidence("book", v, "history").rule_id} / {x.id} /{" "}
											{contentEdition}
										</small>
										<small>
											คำแนะนำ DD-ORIGINAL / history / creative /{" "}
											{evidence("original", v, "history").rule_id} / {x.id} /{" "}
											{contentEdition}
										</small>
									</details>
								</div>
							))}
							<Evidence ids={["book"]} v={v} system="history" />
						</details>
					)}
					<Evidence ids={["thai"]} v={v} system="thai" />
				</section>
			)}

		</>
	);
}
export function LifeSection({ c, q, v }: { c: Chart; q: RequestData; v: number }) {
	return (
		<>
			{c.gr && (
				<section id="life">
					<h2>กราฟชีวิต</h2>
					<p>
						เปลี่ยนวันเวลา {c.dawn ? "06:00" : "00:00"} น. กราฟนี้นับอายุที่กำลังจะครบ เช่น
						คนอายุ 29 ปีจะอยู่ที่อายุย่าง 30 ปี
					</p>
					<Graph g={c.gr} topic={q.topic} />
					<Evidence ids={lifeSources(c.gr)} system="life" v={v} />
				</section>
			)}

		</>
	);
}
export function BaziSection({ c, q, v }: { c: Chart; q: RequestData; v: number }) {
	return (
		<>
			{c.cn && (
				<section id="china">
					<h2>ปาจื้อ</h2>
					<p>
						ตามปฏิทินจีน วันเกิดนี้ตรงกับธาตุ
						{["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"][Math.floor(q.facts.bazi! / 2)]}{" "}
						{
							[
								"ถ้าอยากเริ่มต้นใหม่ คุณอยากฝึกเรื่องไหนก่อน",
								"มีเรื่องอะไรที่อยากเล่าให้คนสำคัญฟัง",
								"ตอนนี้อะไรช่วยให้รู้สึกมั่นคง",
								"มีภาระไหนที่อยากวางลงเพื่อให้วันเบาขึ้น",
								"ลองนึกถึงทางอื่นที่ยังไม่ได้ลอง",
							][Math.floor(q.facts.bazi! / 2)]
						}
					</p>
					<details>
						<summary>ดูตารางวันเกิดตามปฏิทินจีน</summary>
						<p>
							แต่ละแถวแทนปี เดือน วัน หรือเวลาเกิด ใช้เวลาท้องถิ่นและแบ่งเดือนตามฤดูกาลของจีน
						</p>
						{c.cn.rows.map((row, i) => (
							<p key={String(i)}>
								<b>
									เสา{["ปี", "เดือน", "วัน", "เวลา"][i]}{" "}
									{row[0] || "อยู่ช่วงเปลี่ยนสารท"}
								</b>{" "}
								{row.length > 0 && (
									<>
										ธาตุ {row[1]} ธาตุแฝง {row[2]} สิบเทพ {row.slice(3).join(" ")}
									</>
								)}
							</p>
						))}
						<p>
							{c.cn.luck.length > 0 &&
								"เริ่มรอบสิบปี ค.ศ. " + c.cn.luck.join(" / ")}
						</p>
					</details>
					<Evidence ids={["bazi"]} system="bazi" v={v} />
				</section>
			)}

		</>
	);
}
export function WesternSection({ c, q, v }: { c: Chart; q: RequestData; v: number }) {
	const b = q.facts.western;
	return (
		<>
			{c.we && (
				<section id="west">
					<h2>ดวงตะวันตก</h2>
					<p>
						{b !== undefined ? "ดวงอาทิตย์อยู่ในราศี" + signs[b] + " ลองนึกดูว่า " : ""}
						{b !== undefined ? prompts[b] : "อาทิตย์คาบเกี่ยวราศี"}
					</p>
					<Wheel points={c.we.points} />
					<details>
						<summary>มุมสัมพันธ์และดาวจร</summary>
						<p>{c.we.aspects.join(" / ") || "ไม่มีมุมที่ระบุได้"}</p>
						<p>ต้นวันตามเวลาไทย {c.we.transit.join(" / ")}</p>
					</details>
					<Evidence ids={["western"]} system="western" v={v} />
				</section>
			)}

		</>
	);
}
export function SymbolsSection({ c, q, r, v, swatches }: { c: Chart; q: RequestData; r: Receipt; v: number; swatches: string[] }) {
	const wd = new Date(q.day).getUTCDay();
	return (
		<>
			<section>
				<h2>สีและเลขประจำวัน</h2>
				<Guide
					digit={(c.digit + r.offset) % 10}
					colorName={colors[wd][0]}
					dayColor={swatches[wd]}
				/>
				{[new Date(q.day).getUTCDay(), c.weekday].map((x, i) =>
					x === null ? null : (
						<p key={String(i)}>
							<span className="swatch" style={{ background: swatches[x] }} />
							{i ? "สีตามวันเกิด" : "สีวันนี้"} สี{colors[x][0]}
							{swatches[x] !== colors[x][1] && " สีตัวอย่างที่ผู้ดูแลเลือก"}
						</p>
					),
				)}
				<p>
					เลขเล่นสนุก {(c.digit + r.offset) % 10} คิดจากวันที่อ่าน
					{c.weekday !== null ? "และวันเกิด" : ""}{" "}
					{r.offset ? "ปรับค่า " + r.offset : ""} ไม่มีผลต่อโอกาสถูกรางวัล
				</p>
				<Evidence ids={["weekday"]} v={v} system="symbols" />
			</section>

		</>
	);
}
