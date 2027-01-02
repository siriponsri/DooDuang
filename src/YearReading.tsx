import { useLayoutEffect, useRef, useState } from "react";
import { Phrases } from "./Phrases";
import type { life } from "./engines";
import type { Readings } from "./predictions/edited";
import { yearAhead, yearRow } from "./predictions/year";
import "./year-reading.css";

const topics = [
	["work", "งาน"],
	["money", "เงิน"],
	["love", "ความรัก"],
	["watch", "ระวัง"],
] as const;
const height = 330,
	side = 30;

export function YearReading({
	g,
	day,
	readings,
}: {
	g: ReturnType<typeof life>;
	day: string;
	readings?: Readings;
}) {
	const own = g.age + 1,
		year = Number(day.slice(0, 4)) + 543,
		month = Number(day.slice(5, 7)) - 1;
	const reading = yearAhead(g.values, g.age % 12, month, readings);
	const chart = useRef<SVGSVGElement>(null);
	const [width, setWidth] = useState(360);
	useLayoutEffect(() => {
		if (!chart.current) return;
		const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		observer.observe(chart.current);
		return () => observer.disconnect();
	}, []);
	const x = (i: number) => side + ((width - side * 2) * i) / 11;
	const y = (v: number) => 62 + ((12 - v) * (height - 150)) / 11;
	// Labels sit on their own month. When two neighbours would touch, the later one moves up.
	let last = { x: -99, y: 0 };
	const marks = topics
		.map(([key, label]) => ({
			key,
			label,
			...reading[key],
			index: reading.months.findIndex((m) => m.name === reading[key].month),
		}))
		.sort((a, b) => a.index - b.index)
		.map((m) => {
			const px = x(m.index),
				py = y(reading.months[m.index].value),
				low = m.key === "watch";
			let ly = low ? py + 30 : py - 16;
			if (!low) {
				if (px - last.x < 66 && Math.abs(ly - last.y) < 22) ly = last.y - 22;
				last = { x: px, y: ly };
			}
			return { ...m, px, py, ly };
		});
	return (
		<article className="yr-page">
			<header className="yr-head">
				<p>อายุย่าง {own} ปี</p>
				<h1><Phrases>{reading.gist}</Phrases></h1>
			</header>
			<svg
				ref={chart}
				className="yr-chart"
				width="100%"
				height={height}
				role="img"
				aria-label={
					"กราฟสิบสองเดือนข้างหน้า " + marks.map((m) => m.label + " เดือน" + m.month).join(" ")
				}
			>
				{reading.months.map((m, i) => (
					<line
						key={m.name}
						className="yr-grid"
						x1={x(i)}
						x2={x(i)}
						y1={y(m.value)}
						y2={height - 42}
					/>
				))}
				<path className="yr-grid" d={`M0 ${height - 42}H${width}`} />
				<polyline
					className="yr-line"
					pathLength="1"
					points={reading.months.map((m, i) => `${x(i)},${y(m.value)}`).join(" ")}
				/>
				{marks.map((m) => (
					<g key={m.key} className={m.key === "watch" ? "yr-mark yr-low" : "yr-mark"}>
						<circle cx={m.px} cy={m.py} r="7" />
						<text
							x={m.index === 11 ? width : m.px}
							y={m.ly}
							textAnchor={m.index === 11 ? "end" : "middle"}
						>
							{m.label}
						</text>
					</g>
				))}
				{reading.months.map((m, i) => (
					<text
						key={m.name}
						className="yr-month"
						x={x(i)}
						y={height - (width < 620 && i % 2 ? 1 : 20)}
						textAnchor="middle"
					>
						{new Date(Date.UTC(2000, month + i, 1)).toLocaleDateString("th-TH", {
							month: "short",
							timeZone: "UTC",
						})}
					</text>
				))}
			</svg>
			<div className="yr-readings">
				{marks
					.filter((m) => m.key !== "watch")
					.map((m) => (
						<section key={m.key}>
							<p>{m.label}</p>
							<h2>{m.month}</h2>
							<p><Phrases>{m.text}</Phrases></p>
						</section>
					))}
			</div>
			<div className="yr-band">
				<section>
					<p>ระวัง</p>
					<h2>{reading.watch.month}</h2>
					<p><Phrases>{reading.watch.text}</Phrases></p>
				</section>
				<section>
					<p>ควรทำ</p>
					<h2>เริ่มได้เลย</h2>
					<p><Phrases>{reading.act}</Phrases></p>
				</section>
			</div>
			<section className="yr-life">
				<h2>12 ปีนับจากปีนี้</h2>
				<div className="yr-years">
					<div className="yr-lane" aria-hidden="true">
						<svg viewBox="0 0 11 12" preserveAspectRatio="none" aria-hidden="true">
							<polyline points={reading.months.map((m, i) => `${m.value - 1},${i + 0.5}`).join(" ")} />
						</svg>
						{reading.months.map((m, i) => (
							<i
								key={m.name}
								style={{ left: ((m.value - 1) / 11) * 100 + "%", top: ((i + 0.5) / 12) * 100 + "%" }}
							/>
						))}
					</div>
					<ol>
						{/* The life graph repeats every twelve years, so the same twelve values read as years here. */}
						{reading.months.map((m, i) => (
							<li key={m.name}>
								<span>
									<b>{year + i}</b> ย่าง {own + i}
								</span>
								<p><Phrases>{yearRow(m.value, readings)[1]}</Phrases></p>
							</li>
						))}
					</ol>
				</div>
			</section>
			<details className="yr-source">
				<summary>คำทำนายนี้มาจากไหน</summary>
				<p>
					กราฟสิบสองค่านี้คำนวณจากวัน เดือน และปีเกิดแบบไทย ({g.lunar}) ด้วยวิธีเลข 7 ตัว
					แต่ละค่าเป็นของหนึ่งปี ครบสิบสองปีแล้ววนใหม่
				</p>
				<p>
					การนำค่าเดิมมาวางลงในสิบสองเดือน และเหตุการณ์ในคำทำนาย เป็นวิธีของเว็บนี้เอง
					ในตำราไม่มี
				</p>
			</details>
		</article>
	);
}
