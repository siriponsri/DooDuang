import { useLayoutEffect, useRef, useState } from "react";
import { deckSize, spreadSize } from "./deckSizes";
import "./card-table.css";

const labels = ["ช่วงนี้", "กำลังจะเข้ามา", "ปลายทาง"];
const headings = [
	"เลือกใบแรก สำหรับช่วงนี้",
	"ใบที่สอง สำหรับเรื่องที่กำลังจะเข้ามา",
	"ใบสุดท้าย สำหรับปลายทาง",
	"ครบสามใบแล้ว",
];

function randomBelow(limit: number) {
	const value = new Uint32Array(1);
	const ceiling = Math.floor(0x100000000 / limit) * limit;
	do crypto.getRandomValues(value);
	while (value[0] >= ceiling);
	return value[0] % limit;
}
function shuffle() {
	const result = Array.from({ length: deckSize }, (_, i) => i);
	for (let i = result.length - 1; i > 0; i--) {
		const j = randomBelow(i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}
function CardArt() {
	return (
		<svg viewBox="0 0 100 160" aria-hidden="true" focusable="false">
			<rect x="3" y="3" width="94" height="154" rx="3" className="ct-frame" />
			<rect x="9" y="9" width="82" height="142" rx="1" className="ct-inner" />
			<path
				d="M17 20h66M17 140h66M20 17v126M80 17v126M50 20v17M50 123v17M20 80h13M67 80h13"
				className="ct-fine"
			/>
			<g className="ct-fine">
				{Array.from({ length: 16 }, (_, i) => (
					<path
						key={String(i)}
						d="M50 48l-2 -5 2 -5 2 5Z"
						transform={"rotate(" + i * 22.5 + " 50 80)"}
					/>
				))}
			</g>
			<circle cx="50" cy="80" r="25" className="ct-fine" />
			<circle cx="50" cy="80" r="30" className="ct-fine ct-dotted" />
			<path
				d="M50 57l4 17 16 6-16 5-4 18-5-18-15-5 15-6z M39 69l22 22 M61 69L39 91"
				className="ct-symbol"
			/>
			<path
				d="M25 29l3 5 3-5-3-5z M69 131l3 5 3-5-3-5z M72 29l3 5-3 5-3-5z M28 121l3 5-3 5-3-5z"
				className="ct-fine"
			/>
		</svg>
	);
}
export function CardTable({
	picks,
	onPick,
}: {
	picks: number[];
	onPick: (p: number[]) => void;
}) {
	const [permutation, setPermutation] = useState(shuffle);
	const [all, toggle] = useState(false);
	const [current, move] = useState(0);
	const heading = useRef<HTMLHeadingElement>(null);
	const track = useRef<HTMLElement>(null);
	const slots = useRef<HTMLOListElement>(null);
	const origin = useRef<DOMRect | null>(null);
	const previous = useRef(picks.length);
	const remaining = permutation.filter((p) => !picks.includes(p));
	const last = remaining.length - 1;
	const focus = (index: number) => {
		const target = Math.max(0, Math.min(last, index));
		const el =
			track.current?.querySelectorAll<HTMLButtonElement>(".ct-card")[target];
		if (!el) return;
		move(target);
		el.focus({ preventScroll: true });
		el.scrollIntoView({
			block: "nearest",
			inline: "center",
			behavior: "instant",
		});
	};
	useLayoutEffect(() => {
		const old = previous.current;
		previous.current = picks.length;
		if (picks.length <= old) return;
		heading.current?.focus({ preventScroll: true });
		const from = origin.current;
		origin.current = null;
		const card = slots.current?.children[old]?.querySelector("svg");
		if (
			!card ||
			!from ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		const to = card.getBoundingClientRect();
		if (!to.width) return;
		card.animate(
			[
				{
					transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`,
					transformOrigin: "top left",
				},
				{ transform: "none", transformOrigin: "top left" },
			],
			{ duration: 480, easing: "ease-out" },
		);
	}, [picks.length]);
	useLayoutEffect(() => {
		const rail = track.current;
		if (!rail || all) return;
		let frame = 0;
		const arc = () => {
			const first = rail.children[0] as HTMLElement | undefined;
			const second = rail.children[1] as HTMLElement | undefined;
			if (!first || !second) return;
			const stride = second.offsetLeft - first.offsetLeft;
			if (!stride) return;
			const middle =
				(rail.scrollLeft + rail.clientWidth / 2 - first.clientWidth / 2 - 6) /
				stride;
			const range = rail.clientWidth / (2 * stride);
			for (let i = 0; i < remaining.length; i++) {
				const d = Math.max(-1, Math.min(1, (i - middle) / range));
				const item = rail.children[i] as HTMLElement;
				item.style.setProperty("--tilt", d * 9 + "deg");
				item.style.setProperty("--rise", Math.round(19 * d * d) + "px");
			}
		};
		const update = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(arc);
		};
		arc();
		const observer = new ResizeObserver(update);
		observer.observe(rail);
		rail.addEventListener("scroll", update, { passive: true });
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			rail.removeEventListener("scroll", update);
		};
	}, [all, remaining.length]);
	return (
		<section className="card-table" aria-label="เลือกไพ่สามใบ">
			<div className="ct-heading">
				<h2 ref={heading} tabIndex={-1}>
					{headings[Math.min(picks.length, spreadSize)]}
				</h2>
				<p className="ct-progress" aria-live="polite">
					เลือกแล้ว {picks.length} จาก 3 ใบ
				</p>
			</div>
			{picks.length === 0 && (
				<p className="ct-intro">นึกถึงเรื่องที่อยากรู้ แล้วแตะใบที่รู้สึกว่าใช่</p>
			)}
			<ol className="ct-tray" ref={slots}>
				{labels.map((label, i) => (
					<li key={label}>
						{picks[i] !== undefined ? (
							<button
								type="button"
								className="ct-slot"
								aria-label={"เอาใบที่ " + (i + 1) + " คืนสำรับ"}
								onClick={() => onPick(picks.filter((_, n) => n !== i))}
							>
								<CardArt />
							</button>
						) : (
							<span className="ct-slot" aria-hidden="true" />
						)}
						<span>{label}</span>
					</li>
				))}
			</ol>
			<div className="ct-instruction">
				<button type="button" aria-expanded={all} onClick={() => toggle(!all)}>
					{all ? "เรียงเป็นแถว" : "กางทุกใบ"}
				</button>
			</div>
			<div className="deal-surface">
				<section
					ref={track}
					className={"ct-fan" + (all ? " ct-open" : "")}
					aria-label="สำรับไพ่ทาโรต์"
				>
					{remaining.map((pos, index) => (
						<button
							type="button"
							className="ct-card"
							key={pos}
							tabIndex={Math.min(current, last) === index ? 0 : -1}
							aria-label={"เลือกไพ่ใบที่ " + (index + 1)}
							disabled={picks.length >= spreadSize}
							onFocus={() => move(index)}
							onKeyDown={(e) => {
								const row = all
									? Math.max(
											1,
											Math.round(
												(track.current?.clientWidth ?? 0) /
													(e.currentTarget.offsetWidth + 6),
											),
										)
									: 1;
								const target = (
									{
										ArrowLeft: index - 1,
										ArrowRight: index + 1,
										ArrowDown: index + row,
										ArrowUp: index - row,
										Home: 0,
										End: last,
									} as Record<string, number>
								)[e.key];
								if (typeof target === "number") {
									e.preventDefault();
									focus(target);
								}
							}}
							onClick={(e) => {
								origin.current =
									e.currentTarget
										.querySelector("svg")
										?.getBoundingClientRect() ?? null;
								onPick([...picks, pos]);
							}}
						>
							<CardArt />
						</button>
					))}
				</section>
				{!all && (
					<div className="ct-scroll">
						<button
							type="button"
							aria-label="เลื่อนไพ่ไปทางซ้าย"
							onClick={() => focus(current - 4)}
						>
							‹
						</button>
						<button
							type="button"
							aria-label="เลื่อนไพ่ไปทางขวา"
							onClick={() => focus(current + 4)}
						>
							›
						</button>
					</div>
				)}
			</div>
			<div className="ct-actions">
				<button
					type="button"
					onClick={() => {
						setPermutation(shuffle());
						onPick([]);
					}}
				>
					สับไพ่
				</button>
				<button
					type="button"
					disabled={picks.length >= spreadSize}
					onClick={() =>
						onPick([...picks, ...remaining.slice(0, spreadSize - picks.length)])
					}
				>
					เลือกให้ฉัน
				</button>
			</div>
		</section>
	);
}
