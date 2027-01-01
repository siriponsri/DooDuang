import { useRef, useState } from "react";
import "./card-table.css";

const decks = ["ทาโรต์", "เลอนอร์มองด์", "ออราเคิล", "ไพ่จีน"] as const;

function randomBelow(limit: number): number {
	const values = new Uint32Array(1);
	const ceiling = Math.floor(0x100000000 / limit) * limit;
	do crypto.getRandomValues(values);
	while (values[0] >= ceiling);
	return values[0] % limit;
}

function shuffle(): number[] {
	const result = [0, 1, 2, 3, 4];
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

export function CardTable({
	picks,
	onPick,
}: {
	picks: number[];
	onPick: (p: number[]) => void;
}) {
	const [permutation, setPermutation] = useState(shuffle);
	const [deal, setDeal] = useState(0);
	const lock = useRef({ step: picks.length, locked: false });
	if (lock.current.step !== picks.length)
		lock.current = { step: picks.length, locked: false };
	const step = Math.min(picks.length, decks.length);
	const choose = (index: number) => {
		if (step >= decks.length || lock.current.locked) return;
		lock.current.locked = true;
		onPick([...picks, permutation[index]]);
		setPermutation(shuffle());
		setDeal((value) => value + 1);
	};
	const chooseRest = () => {
		if (step >= decks.length || lock.current.locked) return;
		lock.current.locked = true;
		const rest = Array.from({ length: decks.length - step }, () =>
			randomBelow(5),
		);
		onPick([...picks, ...rest]);
	};
	return (
		<section className="card-table" aria-label="เลือกไพ่สี่สำรับ">
			<div className="ct-heading">
				<div>
					<p className="ct-kicker">เลือกไพ่ทีละสำรับ</p>
					<h2>{step < 4 ? `เลือกไพ่ ${decks[step]}` : "เลือกไพ่ครบแล้ว"}</h2>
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
						<span className="ct-slot" aria-hidden="true">
							{index < step ? "✓" : index + 1}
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
					<p className="ct-instruction">แตะไพ่หนึ่งใบจากสำรับนี้</p>
					<div key={`${step}-${deal}`} className={`ct-fan ct-deck-${step}`}>
						{permutation.map((pos, index) => (
							<button
								type="button"
								className={`ct-card ct-card-${index}`}
								key={pos}
								onClick={() => choose(index)}
								aria-label={`เลือกไพ่ ${decks[step]} ใบที่ ${index + 1}`}
							>
								<CardArt deck={step} />
							</button>
						))}
					</div>
					<div className="ct-actions">
						<button
							type="button"
							onClick={() => {
								if (!lock.current.locked) {
									setPermutation(shuffle());
									setDeal((value) => value + 1);
								}
							}}
						>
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
							setPermutation(shuffle());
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
