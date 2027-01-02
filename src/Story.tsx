import { useState, useRef, lazy, Suspense } from "react";
import "./home.css";
import { Dao } from "./Dao";
import { topics } from "./catalog";
import { focus, type Topic } from "./reflections";

type Scene = { title: string; text: string; back?: boolean };
function Emblem({ index }: { index: number }) {
	return (
		<svg
			viewBox="0 0 110 116"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinejoin="round"
			strokeLinecap="round"
			aria-hidden="true"
		>
			<rect x="5" y="5" width="100" height="106" rx="7" />
			<path d="M10 22q12 0 12-12m66 0q0 12 12 12m0 72q-12 0-12 12m-66 0q0-12-12-12" />
			<path d="m55 10 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor" />
			{
				[
					<g key="moon">
						<path
							d="M46 32a27 27 0 1 0 29 40Q39 79 46 32Z"
							fill="currentColor"
						/>
						<path d="m71 34 3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM19 87q12-10 24 0t24 0 24 0" />
					</g>,
					<g key="sun">
						<circle cx="55" cy="58" r="16" fill="currentColor" />
						{Array.from({ length: 16 }, (_, i) => (
							<path
								key={String(i)}
								d={i % 2 ? "M55 36v-4" : "M55 36v-9"}
								transform={"rotate(" + i * 22.5 + " 55 58)"}
							/>
						))}
					</g>,
					<g key="lotus">
						<path d="M55 85Q21 67 55 30Q87 67 55 85Z" fill="currentColor" />
						<path d="M55 85Q20 85 21 49Q39 53 55 85Q71 53 89 49Q90 85 55 85ZM30 91h50M41 98h28" />
					</g>,
					<g key="peak">
						<path d="M16 82l29-48 15 23 10-17 24 42ZM21 90h68M35 98h38M34 54l12 5 8-8" />
						<circle cx="73" cy="31" r="5" fill="currentColor" />
					</g>,
					<g key="wind">
						<path d="M18 48H63C91 48 66 16 57 37M26 58H80C105 59 80 29 76 47M19 68H60C90 68 66 98 57 80M29 79H42" />
					</g>,
				][index % 5]
			}
		</svg>
	);
}
const PreviewGraph = lazy(() => import("./PreviewGraph"));
export function Story({
	scenes,
	topic,
	sample = false,
}: {
	scenes: Scene[];
	topic: Topic;
	sample?: boolean;
}) {
	const [active, pick] = useState(0),
		[done, mark] = useState(false),
		start = useRef<number | null>(null);
	const names =
		scenes.length === 4
			? ["ทาโรต์", "เลอนอร์มองด์", "ออราเคิล", "ไพ่จีน"]
			: scenes.length === 5
				? ["สถานการณ์", "สิ่งที่ช่วย", "ข้อจำกัด", "ทางเลือก", "ก้าวถัดไป"]
				: scenes.length === 3
					? ["ที่ผ่านมา", "ตอนนี้", "ทางเลือก"]
					: ["วันนี้"];
	const current = scenes[active];
	return (
		<div
			className="story"
			onTouchStart={(e) => {
				start.current = e.touches[0].clientX;
			}}
			onTouchEnd={(e) => {
				if (start.current == null) return;
				const dx = e.changedTouches[0].clientX - start.current;
				start.current = null;
				if (Math.abs(dx) > 50)
					pick(
						Math.min(scenes.length - 1, Math.max(0, active - Math.sign(dx))),
					);
			}}
		>
			<div className="response">
				<fieldset className="chapter" aria-label="เลือกบทในรายงาน">
					{scenes.map((scene, i) => (
						<button
							className="leaf"
							key={names[i]}
							type="button"
							aria-pressed={i === active}
							onClick={() => pick(i)}
							aria-label={names[i] + " " + scene.title}
						>
							<span className="face" aria-hidden="true">
								<Emblem index={i} />
							</span>
							<span>{names[i]}</span>
						</button>
					))}
				</fieldset>
				<div className="leaftext" aria-live="polite">
					<div className="appear" key={current.title + active}>
						<small>
							{sample ? "ตัวอย่างเรื่อง" : "ไพ่เรื่อง"}
							{topics[topic]} ใบที่ {active + 1} จาก {scenes.length}
						</small>
						<h3>
							{current.title}
							{current.back ? " กลับหัว" : ""}
						</h3>
						<p>{current.text}</p>
					</div>
				</div>
				{active < scenes.length - 1 ? (
					<button type="button" onClick={() => pick(active + 1)}>
						อ่าน{names[active + 1]}
					</button>
				) : (
					scenes.length > 1 && (
						<button type="button" onClick={() => pick(0)}>
							ย้อนกลับไปใบแรก
						</button>
					)
				)}
				{!sample && scenes.length > 1 && (
					<details>
						<summary>อ่านไพ่ทั้งชุด</summary>
						{scenes.map((s, i) => (
							<p key={names[i]}>
								<strong>
									{names[i]} {s.title}
									{s.back ? " กลับหัว" : ""}
								</strong>
								<br />
								{s.text}
							</p>
						))}
					</details>
				)}
				{sample && active === scenes.length - 1 && (
					<button type="button" aria-pressed={done} onClick={() => mark(!done)}>
						{done ? "เลือกไว้แล้ว" : "อยากลองทำข้อนี้"}
					</button>
				)}
			</div>
		</div>
	);
}
export function SampleBook({ topic }: { topic: Topic }) {
	const [opened, toggle] = useState(false);
	const sample = {
		work: [
			"งานเดิมเริ่มจำเจ",
			"คุณฝึกสิ่งเดิมจนคล่อง แต่เริ่มอยากใช้ทักษะอื่นบ้าง",
			"ลองแยกดูว่าคุณอยากเปลี่ยนงานหรือแค่อยากเปลี่ยนวิธีทำงาน",
		],
		love: [
			"อยากรู้จักเขาให้มากขึ้น",
			"มีบางอย่างที่ทำให้คุณรู้สึกว่าคุยกันได้สบายใจ",
			"ลองทบทวนว่าตอนไหนที่ทั้งสองฝ่ายเป็นตัวเองได้มากที่สุด",
		],
		today: [
			"วันนี้จะเริ่มจากตรงไหน",
			"มีเรื่องเล็ก ๆ ที่เลื่อนมาหลายวัน",
			"ลองดูว่าถ้าจบเรื่องไหนก่อน งานที่เหลือจะง่ายขึ้น",
		],
		money: [
			"อยากรู้ว่าเงินหายไปไหน",
			"รายจ่ายเล็ก ๆ หลายรายการอาจจำยากกว่ารายการใหญ่",
			"ลองแยกของที่ใช้จริงออกจากของที่ซื้อเพราะเคยชิน",
		],
		choice: [
			"ยังลังเลระหว่างสองทาง",
			"คุณมีเหตุผลที่ดีให้กับทั้งสองทาง",
			"ลองถามตัวเองว่าทางไหนเปิดโอกาสให้กลับมาเปลี่ยนใจได้",
		],
	}[topic];
	return (
		<section className="sample">
			<div className="samplehead">
				<div className="copy">
					<h2>ตัวอย่าง เกิด 15 พฤษภาคม 2533</h2>
					<p>ดูตัวอย่างได้โดยไม่ใช้สิทธิ์</p>
				</div>
				<button
					type="button"
					aria-expanded={opened}
					onClick={() => toggle(!opened)}
				>
					{opened ? "เก็บตัวอย่าง" : "ดูรายงานตัวอย่าง"}
				</button>
			</div>
			<div className="sample-preview">
				<Suspense fallback={<p>กำลังโหลดกราฟตัวอย่าง</p>}>
					<PreviewGraph />
				</Suspense>
				<div className="sample-cards">
					<h3>ตัวอย่างไพ่</h3>
					<div>
						{[0, 1, 2, 3].map((i) => (
							<Emblem key={i} index={i} />
						))}
					</div>
				</div>
			</div>
			{opened && (
				<Story
					key={topic}
					sample
					topic={topic}
					scenes={[
						{ title: "เรื่องที่ติดอยู่ในใจ", text: sample[1] },
						{ title: "อีกมุมที่น่าคิด", text: sample[2] },
						{ title: "ลองทำวันนี้", text: focus(topic, 0)[2] },
					]}
				/>
			)}
		</section>
	);
}
export function Guide({
	digit,
	dayColor,
	colorName,
}: {
	digit: number;
	dayColor: string;
	colorName: string;
}) {
	const [flipped, flip] = useState(false);
	return (
		<div className="guide">
			<Dao mini />
			<div>
				<strong>น้องดาวชวนดู</strong>
				<p>{flipped ? "เลขเล่นสนุกของคุณ" : "สีประจำวันนี้"}</p>
			</div>
			<button
				type="button"
				onClick={() => flip(!flipped)}
				aria-label={flipped ? "กลับไปดูสีวันนี้" : "เปิดเลขเล่นสนุก"}
			>
				<b key={String(flipped)} className="appear">
					{flipped ? (
						digit
					) : (
						<>
							<span className="swatch" style={{ background: dayColor }} />
							{colorName}
						</>
					)}
				</b>
				<small>{flipped ? "ดูสีวันนี้" : "แตะดูเลข"}</small>
			</button>
		</div>
	);
}
