import { useEffect, useRef, useState } from "react";
import type { life } from "./engines";
import type { Topic } from "./reflections";
import { explainColumn, graphReading } from "./almanacKnowledge";
import { contentEdition } from "./catalog";
import "./life-graph.css";

export function LifeGraph({
	g,
	topic,
}: {
	g: ReturnType<typeof life>;
	topic: Topic;
}) {
	const own = Math.max(1, Math.min(108, g.age + 1));
	const [age, setAge] = useState(own);
	const [round, setRound] = useState(Math.floor((own - 1) / 12));
	const [nine, setNine] = useState(false);
	const [col, setCol] = useState(0);
	const [width, setWidth] = useState(355);
	const chart = useRef<SVGSVGElement>(null);
	useEffect(() => {
		const element = chart.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) =>
			setWidth(entry.contentRect.width),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	const start = round * 12 + 1;
	const index = (age - 1) % 12;
	const note = graphReading(g.values, index, topic, age);
	const choose = (next: number) => {
		setAge(next);
		setRound(Math.floor((next - 1) / 12));
	};
	const changeRound = (next: number) => {
		setRound(next);
		setAge(next * 12 + index + 1);
	};
	const left = 30,
		right = 8,
		step = Math.max(1, (width - left - right) / 12);
	const x = (i: number) => left + step * (i + 0.5);
	const y = (v: number) => 200 - v * 12;
	const active = g.cycle.find((segment) => segment.current);
	return (
		<div className="lifegraph">
			<p>วันเกิดตามปฏิทินไทย {g.lunar}</p>
			<figure className="graphbox">
				<div className="lg-head" aria-live="polite">
					<div>
						<span>{age === own ? "ปีปัจจุบัน" : "ปีที่เลือก"}</span>
						<h3>อายุย่าง {age} ปี</h3>
					</div>
					<strong>
						{g.values[index]} <small>จาก 12</small>
					</strong>
				</div>
				<div className="lg-chart-title">
					<b>ค่าตามตำรา</b>
					<span>อายุย่างเป็นปี</span>
				</div>
				<svg
					ref={chart}
					className="lg-chart"
					width="100%"
					height="245"
					role="img"
					aria-label={
						"ค่ากราฟอายุย่าง " +
						start +
						" ถึง " +
						(start + 11) +
						" ตามลำดับ " +
						g.values.join(", ")
					}
					onPointerUp={(event) => {
						const bounds = event.currentTarget.getBoundingClientRect();
						const i = Math.floor((event.clientX - bounds.left - left) / step);
						if (i >= 0 && i < 12) choose(start + i);
					}}
				>
					<rect
						className="lg-band"
						x={left + (age - start) * step}
						y="8"
						width={step}
						height="225"
					/>
					{[0, 3, 6, 9, 12].map((v) => (
						<g key={v}>
							<line
								className="lg-grid"
								x1={left}
								x2={width - right}
								y1={y(v)}
								y2={y(v)}
							/>
							<text x="0" y={y(v) + 5}>
								{v}
							</text>
						</g>
					))}
					<polyline
						className="lg-series"
						pathLength="1"
						points={g.values.map((v, i) => x(i) + "," + y(v)).join(" ")}
					/>
					{g.values.map((v, i) => (
						<g key={String(i)}>
							<circle className="lg-point" cx={x(i)} cy={y(v)} r="4" />
							<text className="lg-value" x={x(i)} y={y(v) - 10}>
								{v}
							</text>
							<text className="lg-axis-label" x={x(i)} y="224">
								{start + i}
							</text>
							{start + i === own && (
								<>
									<path
										className="lg-marker"
										d={"M" + (x(i) - 5) + " 232 h10 l-5 7 z"}
									/>
									<title>ปีนี้</title>
								</>
							)}
						</g>
					))}
				</svg>
				{own >= start && own <= start + 11 && (
					<p className="lg-current-key">▼ ปีนี้ อายุย่าง {own} ปี</p>
				)}
				<div className="lg-round">
					<button
						type="button"
						disabled={round === 0}
						onClick={() => changeRound(round - 1)}
					>
						รอบก่อนหน้า
					</button>
					<b>
						รอบอายุย่าง {start} ถึง {start + 11}
					</b>
					<button
						type="button"
						disabled={round === 8}
						onClick={() => changeRound(round + 1)}
					>
						รอบถัดไป
					</button>
				</div>
				<div className="lg-controls">
					<button
						type="button"
						aria-label="ปีก่อนหน้า"
						disabled={age === 1}
						onClick={() => choose(age - 1)}
					>
						‹
					</button>
					<label>
						อายุย่าง{" "}
						<select
							value={age}
							onChange={(e) => choose(Number(e.target.value))}
						>
							{g.values.map((value, i) => (
								<option key={String(i)} value={start + i}>
									{start + i} ปี ค่า {value}
								</option>
							))}
						</select>
					</label>
					<button
						type="button"
						aria-label="ปีถัดไป"
						disabled={age === 108}
						onClick={() => choose(age + 1)}
					>
						›
					</button>
					<button type="button" onClick={() => choose(own)}>
						ปีนี้
					</button>
				</div>
				<div className="lg-reading" aria-live="polite">
					<b>{note.fact}</b>
					<p>
						<span>ตัวอย่างชวนคิด</span>
						<br />
						{note.text}
					</p>
				</div>
				<small>ค่านี้เป็นสัญลักษณ์ตามตำรา ใช้ทำนายอายุขัยไม่ได้</small>
			</figure>
			<section className="lg-cycle">
				<h3>มหาทักษา 108 ปี</h3>
				{g.cycle.length ? (
					<>
						<div className="lg-strip">
							{g.cycle.map((segment) => (
								<div
									className="lg-segment"
									key={segment.from}
									style={{ flexGrow: segment.to - segment.from }}
								>
									<b>{segment.star}</b>
									<span>
										{segment.from} ถึง {segment.to}
									</span>
								</div>
							))}
							<span
								className="lg-position"
								style={{
									left:
										Math.max(
											0,
											Math.min(100, ((g.age - g.cycle[0].from) / 108) * 100),
										) + "%",
								}}
							>
								อายุ {g.age} ปี
							</span>
						</div>
						<ol className="lg-cycle-list">
							{g.cycle.map((segment) => (
								<li key={segment.from}>
									ดาว{segment.star} อายุ {segment.from} ถึงก่อน {segment.to} ปี{" "}
									{segment.current && <b>อายุ {g.age} ปี</b>}
								</li>
							))}
						</ol>
						{active && (
							<p>
								ดาว{active.star} ดูแลช่วงอายุ {active.from} ถึงก่อน {active.to} ปี
								และดาว{active.minor}แทรก
							</p>
						)}
					</>
				) : (
					<p>ยังระบุดาวเริ่มต้นไม่ได้ เพราะไม่ทราบเวลาเกิดที่แน่ชัด</p>
				)}
				<details>
					<summary>การเริ่มรอบมหาทักษา</summary>
					<p>
						มหาทักษาเริ่มวันใหม่เวลา 06:00 น. คนเกิดตั้งแต่วันพุธ 18:00 น. ถึงก่อนวันพฤหัสบดี
						06:00 น. เริ่มรอบด้วยดาวราหู
					</p>
				</details>
			</section>
			<section className="lg-bases">
				<h3>เลข 7 ตัว</h3>
				<p>
					แต่ละแถวเรียกว่า “ฐาน” สามแถวแรกแทนวัน เดือน และปีเกิด
					แถวที่สี่เป็นผลบวกของแต่ละช่อง
				</p>
				<button
					type="button"
					aria-pressed={nine}
					onClick={() => setNine(!nine)}
				>
					{nine ? "แสดง 4 ฐาน" : "แสดงครบ 9 ฐาน"}
				</button>
				<table>
					<tbody>
						{g.rows.slice(0, nine ? 9 : 4).map((row, i) => (
							<tr key={String(i)}>
								<th scope="row">ฐาน {i + 1}</th>
								{row.map((v, j) => (
									<td key={String(j)}>{v}</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
				<details>
					<summary>ตัวเลขในแต่ละฐานมาจากไหน</summary>
					<p>เลือกช่องที่จะดูวิธีคิด</p>
					<div className="lg-columns">
						{g.rows[0].map((_, i) => (
							<button
								type="button"
								key={String(i)}
								aria-pressed={col === i}
								onClick={() => setCol(i)}
							>
								ช่องที่ {i + 1}
							</button>
						))}
					</div>
					<div aria-live="polite">
						{explainColumn(g.rows, col)
							.slice(0, nine ? 6 : 1)
							.map((text) => (
								<p key={text}>{text}</p>
							))}
					</div>
					{!nine && <p>เลือกแสดงครบ 9 ฐานเพื่อดูวิธีคิดต่อ</p>}
				</details>
			</section>
			<details className="lg-reference">
				<summary>รหัสอ้างอิงคำชวนคิด</summary>
				<small>
					DD-ORIGINAL / {note.id} / {contentEdition}
				</small>
			</details>
		</div>
	);
}
export default LifeGraph;
