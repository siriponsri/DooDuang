import { marks, motifOf, suits } from "./Emblem";
import { cardTitle } from "./cardNames";

const roman =
	"0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI".split(
		" ",
	);
const L = 66,
	C = 100,
	R = 134;
// Number cards carry their real count of suit marks, like a printed deck.
const pips: [number, number][][] = [
	[[C, 152]],
	[[C, 100], [C, 204]],
	[[C, 92], [L, 196], [R, 196]],
	[[L, 100], [R, 100], [L, 204], [R, 204]],
	[[L, 88], [R, 88], [C, 152], [L, 216], [R, 216]],
	[[L, 84], [R, 84], [L, 152], [R, 152], [L, 220], [R, 220]],
	[[C, 76], [L, 124], [R, 124], [L, 176], [R, 176], [L, 228], [R, 228]],
	[[L, 74], [R, 74], [L, 126], [R, 126], [L, 178], [R, 178], [L, 230], [R, 230]],
	[[C, 64], [L, 92], [R, 92], [L, 138], [R, 138], [L, 184], [R, 184], [L, 230], [R, 230]],
	[[C, 62], [L, 86], [R, 86], [L, 130], [R, 130], [L, 174], [R, 174], [L, 218], [R, 218], [C, 242]],
];
const courts = ["star", "wind", "flower", "crown"] as const;

function Mark({ d, x, y, size }: { d: string; x: number; y: number; size: number }) {
	const k = size / 64;
	return (
		<path
			d={d}
			transform={`translate(${x - size / 2} ${y - size / 2}) scale(${k})`}
			strokeWidth={1.7 / k}
		/>
	);
}
function Frame() {
	return (
		<>
			<rect width="200" height="320" fill="#19374a" stroke="none" />
			<rect x="7" y="7" width="186" height="306" strokeWidth="1.4" />
			<rect x="12" y="12" width="176" height="296" strokeWidth=".7" />
		</>
	);
}
const line = {
	viewBox: "0 0 200 320",
	fill: "none",
	stroke: "#e3c88f",
	strokeLinecap: "round",
	strokeLinejoin: "round",
} as const;

export function TarotCard({ id, reversed = false }: { id: string; reversed?: boolean }) {
	const [group, num] = id.split("-"),
		n = Number(num),
		major = group === "major",
		suit = major ? "" : marks[suits[group]];
	return (
		<svg
			{...line}
			className="tarot-card"
			role="img"
			aria-label={"ไพ่" + cardTitle("tarot", { id, name: "" }) + (reversed ? " กลับหัว" : "")}
		>
			<Frame />
			<g transform={reversed ? "rotate(180 100 160)" : undefined}>
				{(major || n > 10) && (
					<>
						<path d="M26 262V112A74 74 0 0 1 174 112V262Z" strokeWidth="1" />
						<path d="M32 256V112A68 68 0 0 1 168 112V256Z" strokeWidth=".6" />
					</>
				)}
				{major && (
					<>
						<circle cx="100" cy="146" r="56" strokeWidth=".8" />
						{Array.from({ length: 24 }, (_, i) => (
							<path
								key={String(i)}
								d={i % 2 ? "M100 84V88" : "M100 78V88"}
								strokeWidth="1"
								transform={`rotate(${i * 15} 100 146)`}
							/>
						))}
						<Mark d={marks[motifOf(id)]} x={100} y={146} size={80} />
						<path d="M44 236Q72 222 100 236T156 236M44 244Q72 230 100 244T156 244" strokeWidth="1" />
					</>
				)}
				{!major && n > 10 && (
					<>
						<Mark d={marks[courts[n - 11]]} x={100} y={92} size={58} />
						<path d="M60 134H140M60 139H140" strokeWidth=".8" />
						<Mark d={suit} x={100} y={197} size={96} />
					</>
				)}
				{!major &&
					n <= 10 &&
					pips[n - 1].map(([x, y]) => (
						<Mark
							key={x + "-" + y}
							d={suit}
							x={x}
							y={y}
							size={n === 1 ? 116 : n < 4 ? 78 : n < 7 ? 58 : 42}
						/>
					))}
				<g fill="#f4e6c5" stroke="none" textAnchor="middle" fontFamily="Sarabun, sans-serif" fontWeight="600">
					<text x="100" y={major || n > 10 ? 32 : 36} fontSize="17">
						{major ? roman[n] : n <= 10 ? roman[n] : ""}
					</text>
					<text x="100" y="291" fontSize="18">
						{cardTitle("tarot", { id, name: "" })}
					</text>
				</g>
			</g>
		</svg>
	);
}
export function TarotBack() {
	return (
		<svg {...line} className="tarot-card" aria-hidden="true">
			<Frame />
			{Array.from({ length: 16 }, (_, i) => (
				<path
					key={String(i)}
					d={i % 2 ? "M100 84V106" : "M100 62L106 92L100 112L94 92Z"}
					transform={`rotate(${i * 22.5} 100 160)`}
				/>
			))}
			<circle cx="100" cy="160" r="40" />
			<circle cx="100" cy="160" r="34" strokeWidth=".7" />
			<Mark d={marks.moon} x={100} y={160} size={42} />
			<path d="M24 24H60M24 24V60M176 24H140M176 24V60M24 296H60M24 296V260M176 296H140M176 296V260" />
		</svg>
	);
}
