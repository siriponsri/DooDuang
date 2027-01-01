import { sizes } from "./deckSizes";
import { useRef, useState, useLayoutEffect, type CSSProperties } from "react";
import "./card-table.css";

const decks = ["ทาโรต์", "เลอนอร์มองด์", "ออราเคิล", "ไพ่จีน"] as const;

function randomBelow(limit: number): number {
	const values = new Uint32Array(1);
	const ceiling = Math.floor(0x100000000 / limit) * limit;
	do crypto.getRandomValues(values);
	while (values[0] >= ceiling);
	return values[0] % limit;
}

function shuffle(step: number): number[] {
	const result = Array.from({ length: sizes[step] ?? 0 }, (_, i) => i);
	for (let i = result.length - 1; i > 0; i--) {
		const j = randomBelow(i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

function CardArt({ deck }: { deck: number }) {
	return (
		<svg viewBox="0 0 100 160" aria-hidden="true" focusable="false">
			<rect x="3" y="3" width="94" height="154" rx="3" className="ct-frame" />
			<rect x="9" y="9" width="82" height="142" rx="1" className="ct-inner" />
			<path d="M17 20h66M17 140h66M20 17v126M80 17v126" className="ct-fine" />
			<path d="M50 20v17M50 123v17M20 80h13M67 80h13" className="ct-fine" />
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
			{deck === 0 && (
				<path
					d="M50 57l4 17 16 6-16 5-4 18-5-18-15-5 15-6z M39 69l22 22 M61 69L39 91"
					className="ct-symbol"
				/>
			)}
			{deck === 1 && (
				<path
					d="M50 60c-11 0-18 9-18 20s7 20 18 20c-7-6-10-12-10-20s3-14 10-20z M59 67l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"
					className="ct-symbol"
				/>
			)}
			{deck === 2 && (
				<path
					d="M50 59c-4 9-9 15-18 21 9 6 14 12 18 21 4-9 9-15 18-21-9-6-14-12-18-21z M50 68v24 M38 80h24"
					className="ct-symbol"
				/>
			)}
			{deck === 3 && (
				<>
					<circle cx="50" cy="80" r="17" className="ct-symbol" />
					<path
						d="M50 63c-9 0-9 17 0 17s9 17 0 17 M50 69v1 M50 90v1"
						className="ct-symbol"
					/>
				</>
			)}
			<path
				d="M25 29l3 5 3-5-3-5z M69 131l3 5 3-5-3-5z M72 29l3 5-3 5-3-5z M28 121l3 5-3 5-3-5z"
				className="ct-fine"
			/>
		</svg>
	);
}

function Fan({
	step,
	permutation,
	choose,
}: {
	step: number;
	permutation: number[];
	choose: (index: number, origin: DOMRect) => void;
}) {
	const track = useRef<HTMLElement>(null);
	const [current, move] = useState(0);
	const [all, toggle] = useState(false);
	const last = permutation.length - 1;
	const focus = (index: number) => {
		const target = Math.min(last, Math.max(0, index));
		const el = track.current?.querySelectorAll("button")[target];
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
		const rail = track.current;
		if (!rail || all) return;
		let frame = 0;
		const arc = () => {
			const size = rail.children[0].clientWidth,
				stride =
					(rail.children[1] as HTMLElement).offsetLeft -
					(rail.children[0] as HTMLElement).offsetLeft;
			if (!stride) return;
			const middle =
				(rail.scrollLeft + rail.clientWidth / 2 - size / 2 - 6) / stride;
			const range = rail.clientWidth / (2 * stride);
			for (
				let i = Math.max(0, Math.floor(middle - range - 3));
				i <= Math.min(last, Math.ceil(middle + range + 3));
				i++
			) {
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
	}, [all, last]);
	return (
		<>
			<div className="ct-instruction">
				<span>เลือก 1 ใบจาก {last + 1} ใบ</span>
				<button type="button" aria-expanded={all} onClick={() => toggle(!all)}>
					{all ? "เรียงเป็นแถว" : "กางทุกใบ"}
				</button>
			</div>
			<div className={"deal-surface" + (all ? " expanded" : "")}>
				<section
					ref={track}
					className={"ct-fan ct-deck-" + step + (all ? " ct-open" : "")}
					aria-label={"สำรับ" + decks[step]}
					onScroll={(e) => {
						if (all) return;
						const el = e.currentTarget;
						const stride =
							el.children[1].getBoundingClientRect().left -
							el.children[0].getBoundingClientRect().left;
						if (stride > 0 && !el.contains(document.activeElement))
							move(
								el.scrollLeft < 1
									? 0
									: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
										? last
										: Math.round(
												(el.scrollLeft +
													el.clientWidth / 2 -
													el.children[0].clientWidth / 2) /
													stride,
											),
							);
					}}
				>
					{permutation.map((pos, index) => (
						<button
							type="button"
							className="ct-card"
							key={pos}
							style={
								{ "--i": index, "--side": index % 2 ? 1 : -1 } as CSSProperties
							}
							tabIndex={current === index ? 0 : -1}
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
							onClick={(e) =>
								choose(
									index,
									e.currentTarget.querySelector("svg")!.getBoundingClientRect(),
								)
							}
							aria-label={"เลือกไพ่ " + decks[step] + " ใบที่ " + (index + 1)}
						>
							<CardArt deck={step} />
							<span aria-hidden="true">{index + 1}</span>
						</button>
					))}
				</section>
				{!all && (
					<div className="ct-scroll">
						<button
							type="button"
							aria-label="เลื่อนไพ่ไปทางซ้าย"
							disabled={current === 0}
							onClick={() => focus(current - 4)}
						>
							‹
						</button>
						<input
							aria-label="เลื่อนไปยังไพ่ใบที่"
							type="range"
							min="1"
							max={last + 1}
							value={current + 1}
							onChange={(e) => {
								const index = Number(e.target.value) - 1;
								move(index);
								track.current?.children[index]?.scrollIntoView({
									block: "nearest",
									inline: "center",
									behavior: "instant",
								});
							}}
						/>
						<button
							type="button"
							aria-label="เลื่อนไพ่ไปทางขวา"
							disabled={current === last}
							onClick={() => focus(current + 4)}
						>
							›
						</button>
					</div>
				)}
			</div>
		</>
	);
}
export function CardTable({
	picks,
	onPick,
}: {
	picks: number[];
	onPick: (p: number[]) => void;
}) {
	const [permutation, setPermutation] = useState(() => shuffle(picks.length));
	const [deal, setDeal] = useState(0);
	const lock = useRef({ step: picks.length, locked: false });
	if (lock.current.step !== picks.length)
		lock.current = { step: picks.length, locked: false };
	const step = Math.min(picks.length, decks.length);
	const heading = useRef<HTMLHeadingElement>(null);
	const origin = useRef<DOMRect | null>(null);
	const previous = useRef(step);
	useLayoutEffect(() => {
		if (previous.current === step) return;
		const old = previous.current;
		previous.current = step;
		heading.current?.focus({ preventScroll: true });
		heading.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
		const from = origin.current;
		origin.current = null;
		const card = heading.current
			?.closest(".card-table")
			?.querySelectorAll(".ct-slot")
			[old]?.querySelector("svg");
		if (
			!card ||
			!from ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		const to = card.getBoundingClientRect();
		if (!to.width || from.bottom < 0 || from.top > innerHeight) return;
		const dx = from.left + from.width / 2 - to.left - to.width / 2,
			dy = from.top + from.height / 2 - to.top - to.height / 2;
		card.animate(
			[
				{
					transform:
						"translate(" +
						dx +
						"px," +
						dy +
						"px) scale(" +
						from.width / to.width +
						")",
				},
				{
					offset: 0.38,
					transform:
						"translate(" +
						dx * 0.74 +
						"px," +
						(dy * 0.68 - 28) +
						"px) rotate(-8deg) scale(" +
						(1.05 * from.width) / to.width +
						")",
				},
				{ transform: "none" },
			],
			{ duration: 480, easing: "cubic-bezier(.2,.72,.26,1)" },
		);
	}, [step]);
	const choose = (index: number, rect: DOMRect) => {
		if (step >= decks.length || lock.current.locked) return;
		lock.current.locked = true;
		origin.current = rect;
		onPick([...picks, permutation[index]]);
		setPermutation(shuffle(step + 1));
		setDeal((value) => value + 1);
	};
	const chooseRest = () => {
		if (step >= decks.length || lock.current.locked) return;
		lock.current.locked = true;
		const rest = sizes.slice(step).map((size) => randomBelow(size));
		onPick([...picks, ...rest]);
	};
	return (
		<section className="card-table" aria-label="เลือกไพ่สี่สำรับ">
			<div className="ct-heading">
				<div>
					<p className="ct-kicker">เลือกสำรับละใบ</p>
					<h2 ref={heading} tabIndex={-1}>
						{step < 4 ? decks[step] : "เลือกไพ่ครบแล้ว"}
					</h2>
				</div>
				<p className="ct-progress" aria-live="polite">
					{step} / 4 สำรับ
				</p>
			</div>
			<ol className="ct-tray" aria-label="สำรับไพ่">
				{decks.map((deck, index) => (
					<li
						key={deck}
						className={
							index < step ? "ct-done" : index === step ? "ct-current" : ""
						}
					>
						<span className={"ct-slot ct-deck-" + index} aria-hidden="true">
							{index < step ? <CardArt deck={index} /> : index + 1}
						</span>
						<span>{deck}</span>
						<span className="ct-slot-state">
							{index < step
								? "เลือกแล้ว"
								: index === step
									? "กำลังเลือก"
									: "รอเลือก"}
						</span>
					</li>
				))}
			</ol>
			{step < 4 ? (
				<>
					<Fan
						step={step}
						key={step + "." + deal}
						permutation={permutation}
						choose={choose}
					/>
					<div className="ct-actions">
						<button
							type="button"
							onClick={() => {
								if (!lock.current.locked) {
									setPermutation(shuffle(step));
									setDeal((value) => value + 1);
								}
							}}
						>
							<svg
								aria-hidden="true"
								width="21"
								height="21"
								viewBox="0 0 24 24"
								stroke="currentColor"
								fill="none"
								strokeWidth="1.65"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<path d="M2 6h3c5 0 8 12 13 12h4m-4-4 4 4-4 4M2 18h3c2 0 3-1 5-4m4-5q2-3 4-3h4m-4-4 4 4-4 4" />
							</svg>
							สับไพ่
						</button>
						<button type="button" onClick={chooseRest}>
							เลือกให้ฉัน
						</button>
					</div>
				</>
			) : (
				<div className="ct-ready" role="status">
					<p>ไพ่ทั้งสี่สำรับพร้อมแล้ว</p>
					<button
						type="button"
						onClick={() => {
							onPick([]);
							setPermutation(shuffle(0));
							setDeal((value) => value + 1);
						}}
					>
						เริ่มเลือกใหม่
					</button>
				</div>
			)}
		</section>
	);
}
