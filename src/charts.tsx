import { contentEdition } from "./catalog";
import { useState } from "react";
import { signs } from "./engines";
import { graphReading, explainColumn } from "./almanacKnowledge";
import type { Topic } from "./reflections";
import type { Chart } from "./reading";

export function Wheel({ points }: { points: NonNullable<Chart["th"]>["points"] }) {
	const [s, set] = useState(points[0].sign);
	return (
		<div className="wheelgrid">
			<div className="wheel">
				<svg viewBox="0 0 360 360" aria-hidden="true">
					<path
						className="orbit-mark"
						style={{ transform: "rotate(" + -30 * s + "deg)" }}
						d="M134.4 10 A176 176 0 0 1 225.6 10 L206.7 80.5 A103 103 0 0 0 153.3 80.5Z"
						fill="var(--focus)"
						fillOpacity=".17"
						stroke="var(--focus)"
						strokeWidth="1.8"
					/>
					<circle cx="180" cy="180" r="178" />
					<circle
						cx="180"
						cy="180"
						r="171"
						strokeDasharray="1 4.97"
						strokeWidth="3"
					/>
					{points.map((p) => {
						const list = points.filter((x) => x.sign === p.sign);
						const offset = (list.indexOf(p) - (list.length - 1) / 2) * 0.08;
						const angle = (-p.sign * Math.PI) / 6 + offset;
						return (
							<circle
								key={p.name}
								cx={180 + 94 * Math.sin(angle)}
								cy={180 - 94 * Math.cos(angle)}
								r={p.sign === s ? 4 : 2.7}
								fill={p.sign === s ? "var(--focus)" : "var(--accent)"}
								stroke="var(--wash)"
							/>
						);
					})}
					<circle cx="180" cy="180" r="103" />
					{Array.from({ length: 12 }, (_, i) => (
						<path
							key={String(i)}
							d="M180 2V77"
							transform={"rotate(" + (i * 30 - 15) + " 180 180)"}
						/>
					))}
					<circle cx="180" cy="180" r="82" />
					<circle cx="180" cy="180" r="75" strokeDasharray="1 6.85" />
				</svg>
				<strong>
					{signs[s]}
					<small style={{ display: "block", fontSize: "0.72em" }}>
						{points.filter((p) => p.sign === s).length} ดวง
					</small>
				</strong>
				{signs.map((x, i) => (
					<button
						type="button"
						key={x}
						style={{
							left: 50 + 39 * Math.sin((-i * Math.PI) / 6) + "%",
							top: 50 - 39 * Math.cos((i * Math.PI) / 6) + "%",
						}}
						aria-pressed={i === s}
						onClick={() => set(i)}
					>
						{x}
						<small>{points.filter((p) => p.sign === i).length || ""}</small>
					</button>
				))}
			</div>
			<div className="wheel-info">
				<h3>ราศี{signs[s]}</h3>
				<p>แตะราศีเพื่อดูดาวในตำแหน่งนั้น</p>
				<div aria-live="polite">
					{points
						.filter((x) => x.sign === s)
						.map((x) => (
							<p className="star-row" key={x.name}>
								<b>{x.name}</b> {x.angle} {x.house ? "ภพ " + x.house : ""}{" "}
								{x.standard}
							</p>
						))}
					{!points.some((x) => x.sign === s) &&
						"ไม่มีดาวที่แสดงในราศีนี้ ลองเลือกราศีที่มีตัวเลขกำกับ"}
				</div>
			</div>
		</div>
	);
}
export function Graph({ g, topic }: { g: NonNullable<Chart["gr"]>; topic: Topic }) {
	const [col, pickCol] = useState(0);
	const [selected, set] = useState(g.age % 12),
		[nine, toggle] = useState(false);
	const age = g.age - (g.age % 12) + selected + 1;
	const note = graphReading(g.values, selected, topic, age);
	return (
		<>
			<p>วันเกิดตามปฏิทินไทย {g.lunar}</p>
			<figure className="graphbox">
				<div className="life-now" aria-live="polite">
					<div>
						<small>{selected === g.age % 12 ? "ปีปัจจุบัน" : "ปีที่เลือก"}</small>
						<h3>อายุย่าง {age} ปี</h3>
					</div>
					<strong>
						{g.values[selected]}
						<small> จาก 12</small>
					</strong>
				</div>
				<figcaption>
					<b>ค่าตามตำรา</b>
					<span>อายุย่างเป็นปี</span>
				</figcaption>
				<svg
					className="graph"
					onPointerUp={(e) => {
						const bounds = e.currentTarget.getBoundingClientRect();
						const i = Math.round(
							(((e.clientX - bounds.left) * 410) / bounds.width - 38) / 32,
						);
						if (i >= 0 && i < 12) set(i);
					}}
					viewBox="0 0 410 195"
					role="img"
					aria-label={"ค่าแต่ละปีในรอบนี้ " + g.values.join(", ")}
				>
					<rect
						className="band"
						x={24 + selected * 32}
						y="4"
						width="28"
						height="187"
						rx="4"
					/>
					{[0, 3, 6, 9, 12].map((v) => (
						<g key={v}>
							<path className="axis" d={"M22 " + (160 - v * 11) + "H405"} />
							<text x="10" y={164 - v * 11}>
								{v}
							</text>
						</g>
					))}
					<defs>
						<linearGradient id="lifeWash" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor="var(--focus)" stopOpacity=".27" />
							<stop offset="100%" stopColor="var(--focus)" stopOpacity="0" />
						</linearGradient>
					</defs>
					<polygon
						className="area"
						fill="url(#lifeWash)"
						points={
							"38,160 " +
							g.values
								.map((v, i) => 38 + i * 32 + "," + (160 - v * 11))
								.join(" ") +
							" 390,160"
						}
					/>
					<polyline
						className="series"
						pathLength="1"
						points={g.values
							.map((v, i) => 38 + i * 32 + "," + (160 - v * 11))
							.join(" ")}
					/>
					{g.values.map((v, i) => (
						<g key={String(i)}>
							<circle
								className={selected === i ? "chosen" : "point"}
								cx={38 + 32 * i}
								cy={160 - 11 * v}
								r={selected === i ? 5 : 3}
							/>
							<text x={38 + 32 * i} y={149 - 11 * v}>
								{v}
							</text>
							<text x={38 + 32 * i} y="181">
								{age - selected + i}
							</text>
						</g>
					))}
				</svg>
				<div className="year-controls">
					<button
						type="button"
						aria-label="ปีก่อนหน้า"
						disabled={selected === 0}
						onClick={() => set(selected - 1)}
					>
						‹
					</button>
					<label>
						อายุย่าง
						<select value={selected} onChange={(e) => set(+e.target.value)}>
							{g.values.map((x, i) => (
								<option key={String(i)} value={i}>
									{g.age - (g.age % 12) + i + 1} ปี ค่า {x}
								</option>
							))}
						</select>
					</label>
					<button
						type="button"
						aria-label="ปีถัดไป"
						disabled={selected === 11}
						onClick={() => set(selected + 1)}
					>
						›
					</button>
					<button type="button" onClick={() => set(g.age % 12)}>
						ปีนี้
					</button>
				</div>
				<div className="life-reading" aria-live="polite">
					<b>{note.fact}</b>
					<p>
						<small>ตัวอย่างชวนคิด</small>
						<br />
						{note.text}
					</p>
				</div>
				<small>ค่านี้เป็นสัญลักษณ์ตามตำรา ใช้ทำนายอายุขัยไม่ได้</small>
			</figure>
			<details>
				<summary>รหัสอ้างอิงคำชวนคิด</summary>
				<small>
					DD-ORIGINAL / {note.id} / {contentEdition}
				</small>
			</details>
			<h3>เลข 7 ตัว</h3>
			<p>
				แต่ละแถวเรียกว่า “ฐาน” สามแถวแรกแทนวัน เดือน และปีเกิด แถวที่สี่เป็นผลบวกของแต่ละช่อง
			</p>
			<button type="button" aria-pressed={nine} onClick={() => toggle(!nine)}>
				{nine ? "แสดง 4 ฐาน" : "แสดงครบ 9 ฐาน"}
			</button>
			<table>
				<tbody>
					{g.rows.slice(0, nine ? 9 : 4).map((r, i) => (
						<tr key={String(i)}>
							<th>ฐาน {i + 1}</th>
							{r.map((v, j) => (
								<td key={String(j)}>{v}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			<details>
				<summary>ตัวเลขในแต่ละฐานมาจากไหน</summary>
				<label>
					เลือกช่องที่จะดูวิธีคิด
					<select value={col} onChange={(e) => pickCol(Number(e.target.value))}>
						{g.rows[0].map((_, i) => (
							<option key={String(i)} value={i}>
								ช่องที่ {i + 1}
							</option>
						))}
					</select>
				</label>
				<div aria-live="polite">
					{explainColumn(g.rows, col)
						.slice(0, nine ? 6 : 1)
						.map((x) => (
							<p key={x}>{x}</p>
						))}
				</div>
				{!nine && <p>เลือกแสดงครบ 9 ฐานเพื่อดูวิธีคิดต่อ</p>}
			</details>
			<details>
				<summary>มหาทักษา 108 ปี</summary>
				<p>
					มหาทักษาเริ่มวันใหม่เวลา 06:00 น. คนเกิดตั้งแต่วันพุธ 18:00 น. ถึงก่อนวันพฤหัสบดี
					06:00 น. เริ่มรอบด้วยดาวราหู
				</p>
				{g.cycle.length
					? g.cycle.map((x) => (
							<p key={x.from}>
								{x.from} ถึงก่อน {x.to} ปี ดาว{x.star}{" "}
								{x.current && <b>ช่วงนี้ ดาว{x.minor}แทรก</b>}
							</p>
						))
					: "ยังระบุดาวเริ่มต้นไม่ได้ เพราะไม่ทราบเวลาเกิดที่แน่ชัด"}
			</details>
		</>
	);
}
