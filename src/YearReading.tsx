import { useEffect, useRef, useState } from "react";
import type { life } from "./engines";
import { yearAhead, yearRows } from "./predictions/year";
import "./year-reading.css";

const shortMonths = [
	"ม.ค.",
	"ก.พ.",
	"มี.ค.",
	"เม.ย.",
	"พ.ค.",
	"มิ.ย.",
	"ก.ค.",
	"ส.ค.",
	"ก.ย.",
	"ต.ค.",
	"พ.ย.",
	"ธ.ค.",
];
type Topic = "work" | "money" | "love" | "watch";
const topics: { key: Topic; label: string }[] = [
	{ key: "work", label: "งาน" },
	{ key: "money", label: "เงิน" },
	{ key: "love", label: "ความรัก" },
	{ key: "watch", label: "ระวัง" },
];

export function YearReading({
	g,
	day,
}: {
	g: ReturnType<typeof life>;
	day: string;
}) {
	const own = g.age + 1;
	const [age, setAge] = useState(own);
	const [round, setRound] = useState(Math.floor((own - 1) / 12));
	const [active, setActive] = useState<Topic | null>(null);
	const [width, setWidth] = useState(355);
	const [phone, setPhone] = useState(false);
	const chart = useRef<SVGSVGElement>(null);
	useEffect(() => {
		const element = chart.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) =>
			setWidth(entry.contentRect.width),
		);
		observer.observe(element);
		const media = window.matchMedia("(max-width: 600px)");
		const update = () => setPhone(media.matches);
		update();
		media.addEventListener("change", update);
		return () => {
			observer.disconnect();
			media.removeEventListener("change", update);
		};
	}, []);
	const reading = yearAhead(g.values, g.age % 12, Number(day.slice(5, 7)) - 1);
	const monthStart = Number(day.slice(5, 7)) - 1;
	const height = phone ? 260 : 340;
	const left = phone ? 18 : 28;
	const right = width - left;
	const x = (i: number) => left + ((right - left) * i) / 11;
	const y = (v: number) => 100 + ((12 - v) * (height - (phone ? 165 : 145))) / 11;
	const annotations = topics
		.map((topic) => ({
			...topic,
			index: reading.months.findIndex(
				(m) => m.name === reading[topic.key].month,
			),
		}))
		.sort((a, b) => a.index - b.index);
	const end = Math.max(84, Math.ceil(own / 12) * 12, (round + 1) * 12);
	const start = phone ? round * 12 + 1 : 1;
	const last = phone ? start + 11 : end;
	const count = last - start + 1;
	const lx = (a: number) => left + ((right - left) * (a - start)) / (count - 1);
	const ly = (a: number) => 20 + ((12 - g.values[(a - 1) % 12]) * 150) / 11;
	const choose = (next: number) => {
		const selected = Math.max(1, Math.min(end, next));
		setAge(selected);
		setRound(Math.floor((selected - 1) / 12));
	};
	const gist = yearRows[g.values[(age - 1) % 12] - 1][1];
	const year = Number(day.slice(0, 4)) + 543 + age - own;
	return (
		<div className="yr-page">
			<p className="yr-overline">อายุย่าง {own} ปี</p>
			<h1>{reading.gist}</h1>
			{/* biome-ignore lint/a11y/useSemanticElements: SVG group exposes its focusable chart targets. */}
			<svg
				ref={chart}
				className="yr-month-chart"
				width="100%"
				height={height}
				role="group"
				aria-label="กราฟสิบสองเดือนข้างหน้า"
			>
				{[1, 4, 8, 12].map((v) => (
					<line
						key={v}
						className="yr-grid"
						x1={left}
						x2={right}
						y1={y(v)}
						y2={y(v)}
					/>
				))}
				<text className="yr-hint" x={left} y={90}>
					แรงขึ้น
				</text>
				<text className="yr-hint" x={left} y={height - (phone ? 38 : 29)}>
					ผ่อนลง
				</text>
				<polyline
					className="yr-line yr-draw"
					pathLength="1"
					points={reading.months
						.map((m, i) => `${x(i)},${y(m.value)}`)
						.join(" ")}
				/>
				{annotations.map((a, i) => {
					const px = x(a.index),
						py = y(reading.months[a.index].value);
					const labelX = left + ((right - left) * (i + 0.5)) / 4;
					return (
						// biome-ignore lint/a11y/useSemanticElements: SVG annotations are focusable chart targets.
						<g
							key={a.key}
							className={
								active === a.key ? "yr-annotation yr-active" : "yr-annotation"
							}
							tabIndex={0}
							role="button"
							aria-label={`${a.label} ${reading[a.key].month}`}
							onFocus={() => setActive(a.key)}
							onBlur={() => setActive(null)}
							onPointerEnter={() => setActive(a.key)}
							onPointerLeave={() => setActive(null)}
						>
							<path
								className="yr-leader"
								d={`M ${labelX} 33 L ${px} ${py - 8}`}
							/>
							<text className="yr-label" x={labelX} y={24} textAnchor="middle">
								{a.label}
							</text>
							<circle
								className={a.key === "watch" ? "yr-dot yr-hollow" : "yr-dot"}
								cx={px}
								cy={py}
								r="5"
							/>
						</g>
					);
				})}
				{reading.months.map((m, i) => (
					<text
						className="yr-month"
						key={m.name}
						x={x(i)}
						y={height - (phone && i % 2 === 1 ? 19 : 5)}
						textAnchor={i === 0 ? "start" : i === 11 ? "end" : "middle"}
					>
						{i === 0 ? "เดือนนี้" : shortMonths[(monthStart + i) % 12]}
					</text>
				))}
			</svg>
			<div className="yr-readings">
				{topics.slice(0, 3).map(({ key, label }) => (
					// biome-ignore lint/a11y/noStaticElementInteractions: Focus and hover connect the reading to the chart.
					<section
						key={key}
						className={active === key ? "yr-reading yr-selected" : "yr-reading"}
						// biome-ignore lint/a11y/noNoninteractiveTabindex: The reading is a focusable chart target.
						tabIndex={0}
						onFocus={() => setActive(key)}
						onBlur={() => setActive(null)}
						onPointerEnter={() => setActive(key)}
						onPointerLeave={() => setActive(null)}
					>
						<h2>{label}</h2>
						<h3>{reading[key].month}</h3>
						<p>{reading[key].text}</p>
					</section>
				))}
			</div>
			<div className="yr-band">
				{/* biome-ignore lint/a11y/noStaticElementInteractions: Focus and hover connect the reading to the chart. */}
				<section
					className={active === "watch" ? "yr-selected" : undefined}
					// biome-ignore lint/a11y/noNoninteractiveTabindex: The reading is a focusable chart target.
					tabIndex={0}
					onFocus={() => setActive("watch")}
					onBlur={() => setActive(null)}
					onPointerEnter={() => setActive("watch")}
					onPointerLeave={() => setActive(null)}
				>
					<h2>ระวัง</h2>
					<h3>{reading.watch.month}</h3>
					<p>{reading.watch.text}</p>
				</section>
				<section>
					<h2>เริ่มได้เลย</h2>
					<p>{reading.act}</p>
				</section>
			</div>
			<section className="yr-life">
				<h2>กราฟชีวิตของคุณ</h2>
				<div className="yr-life-reading" aria-live="polite">
					<p>
						อายุย่าง {age} ปี <span>พ.ศ. {year}</span>
					</p>
					<h3>{gist}</h3>
				</div>
				<svg
					className="yr-life-chart"
					width="100%"
					height="215"
					// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: The SVG is the interactive chart slider.
					role="slider"
					tabIndex={0}
					aria-label="เลือกอายุย่าง"
					aria-valuemin={1}
					aria-valuemax={end}
					aria-valuenow={age}
					aria-valuetext={`อายุย่าง ${age} ปี พ.ศ. ${year} ${gist}`}
					onKeyDown={(event) => {
						if (event.key === "ArrowRight" || event.key === "ArrowUp") {
							event.preventDefault();
							choose(age + 1);
						} else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
							event.preventDefault();
							choose(age - 1);
						} else if (event.key === "Home") {
							event.preventDefault();
							choose(1);
						} else if (event.key === "End") {
							event.preventDefault();
							choose(end);
						}
					}}
					onPointerDown={(event) => {
						const bounds = event.currentTarget.getBoundingClientRect();
						choose(
							start +
								Math.round(
									Math.max(
										0,
										Math.min(
											1,
											(event.clientX - bounds.left - left) / (right - left),
										),
									) *
										(count - 1),
								),
						);
					}}
				>
					{Array.from({ length: count }, (_, i) => start + i)
						.filter((a) => (a - 1) % 12 === 0)
						.map((a) => (
							<line
								key={a}
								className="yr-grid"
								x1={lx(a)}
								x2={lx(a)}
								y1="16"
								y2="178"
							/>
						))}
					<polyline
						className="yr-life-line"
						points={Array.from(
							{ length: count },
							(_, i) => `${lx(start + i)},${ly(start + i)}`,
						).join(" ")}
					/>
					{own >= start && own <= last && (
						<g>
							<line
								className="yr-now-line"
								x1={lx(own)}
								x2={lx(own)}
								y1="16"
								y2="180"
							/>
							<text
								className="yr-now"
								x={Math.max(left, Math.min(right - 40, lx(own) + 5))}
								y="13"
							>
								ตอนนี้
							</text>
						</g>
					)}
					{age >= start && age <= last && (
						<circle className="yr-dot" cx={lx(age)} cy={ly(age)} r="6" />
					)}
					<text className="yr-month" x={left} y="207">
						{start}
					</text>
					<text className="yr-month" x={right} y="207" textAnchor="end">
						{last}
					</text>
				</svg>
				<div className="yr-round">
					<button
						type="button"
						disabled={round === 0}
						onClick={() => choose((round - 1) * 12 + ((age - 1) % 12) + 1)}
					>
						รอบก่อนหน้า
					</button>
					<span>
						อายุย่าง {start} ถึง {last} ปี
					</span>
					<button
						type="button"
						onClick={() => {
							const next = (round + 1) * 12 + ((age - 1) % 12) + 1;
							setRound(round + 1);
							setAge(next);
						}}
					>
						รอบถัดไป
					</button>
				</div>
			</section>
			<details className="yr-details">
				<summary>คำอ่านนี้มาจากไหน</summary>
				<p>
					ค่ากราฟทั้งสิบสองค่าคำนวณจากวัน เดือน และปีเกิดตามปฏิทินไทย {g.lunar} ตามวิธีเลข 7
					ตัว
				</p>
				<p>
					การวางค่าลงในสิบสองเดือนข้างหน้า และข้อความทำนายรายเดือน เป็นวิธีของเว็บนี้เอง
					ไม่ได้มาจากตำราเก่า ใช้เพื่อความบันเทิง
				</p>
			</details>
		</div>
	);
}
