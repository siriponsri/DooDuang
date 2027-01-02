import "./card-result.css";
import { cardReading } from "./cardReading";
import { useState } from "react";
import { Emblem } from "./Emblem";
import { Evidence } from "./Evidence";
import { cardTitle } from "./cardNames";
import { Story } from "./Story";
import { spreadDecks as four } from "./deckSizes";
import { deckNames, sourceEdition } from "./catalog";
import type { RequestData } from "./config";
import type { Receipt } from "./client";

export function CardResult({ q, r, subject, summary }: {
	q: RequestData;
	r: Receipt;
	subject: string | undefined;
	summary: string;
}) {
	const [shown, showFace] = useState(0);
	const [opened, setOpened] = useState<number[]>([0]);
	const [turning, setTurning] = useState<number | null>(null);
	const select = (i: number) => {
		if (!opened.includes(i)) { setOpened((old) => [...old, i]); setTurning(i); } else setTurning(null);
		showFace(i);
	};
	const v = r.version;
	const deckAt = (index: number) => (q.picks ? four[index] : q.deck);

	return (
		<>
			{q.deck && r.cards.length > 0 && (
				<section className="cards-report" id="deck">
					{!q.picks && (
						<h2>{q.deck === "custom" ? r.credit : deckNames[q.deck]}</h2>
					)}
					{q.picks && (
						<div className="spread-result">
							{subject && <p className="verdict">{summary}</p>}
							<div className="reading-room">
								<div className="card-copy" aria-live="polite">
									{r.cards.map((card, i) => {
										const text = cardReading(four[i], card, q.topic);
										return <div hidden={i !== shown} className="perspective" key={card.id} id={"face" + i}>
											<div className={"large-card deck-" + i + (turning === i ? " is-turning" : "")} onAnimationEnd={() => setTurning(null)}>
												<div className="card-back" aria-hidden="true" />
												<div className="card-front"><Emblem id={card.id} reversed={!!card.reversed} /></div>
											</div>
											<div className="reading-copy">
												<p className="card-role">{["ประเด็นหลัก", "สิ่งที่ควรสังเกต", "แนวทางรับมือ", "ท่าทีที่เหมาะสม"][i]}</p>
												<h2>{cardTitle(four[i], card)}{card.reversed ? " กลับหัว" : ""}</h2>
												<p className="card-lead">{text.lead}</p>
												{text.watch && <p><b>ระวัง</b> {text.watch}</p>}
												{text.act && <p><b>ควรทำ</b> {text.act}</p>}
												<div className="turn-card"><span>ใบที่ {i + 1} จาก 4</span><button type="button" onClick={() => { const next = (i + 1) % 4; select(next); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#face" + next + " .turn-card button")?.focus({ preventScroll: true })); }}>{i === 3 ? "กลับไปใบแรก" : "อ่านใบถัดไป"}</button></div>
											</div>
										</div>;
									})}
								</div>
								<div className="spread-faces">
									{r.cards.map((card, i) => <a key={card.id} href={"#face" + i} aria-controls={"face" + i} aria-current={shown === i ? "true" : undefined} onClick={(e) => { e.preventDefault(); select(i); }}>
										{opened.includes(i) ? <><Emblem id={card.id} reversed={!!card.reversed} /><b>{cardTitle(four[i], card)}</b></> : <><span className="small-back" aria-hidden="true" /><b>ไพ่ใบที่ {i + 1}</b></>}
										<small>{shown === i ? "กำลังอ่าน" : opened.includes(i) ? "เปิดแล้ว" : "ยังไม่เปิด"}</small>
									</a>)}
								</div>
							</div>
							<section className="spread-summary"><h2>สรุปทั้งสี่ใบ</h2>{r.cards.map((card, i) => opened.includes(i) && <p key={card.id}><b>{cardTitle(four[i], card)}</b> {cardReading(four[i], card, q.topic).lead}</p>)}</section>
						</div>
					)}
					{q.deck === "custom" && (
						<small>สำรับผู้ดูแล DD-ADMIN / {sourceEdition(q.deck, v)}</small>
					)}
					{!q.picks && (
						<>
							{r.cards.length > 1 && <p>เลือกไพ่แต่ละใบเพื่ออ่านได้เลย</p>}
							{["chinese_cards", "oracle", "custom"].includes(q.deck) && (
								<p>สำรับสร้างสรรค์ ใช้สัญลักษณ์ชวนคิด</p>
							)}
							<Story
								key={r.id}
								topic={q.topic}
								scenes={r.cards.map((x, i) => ({
									title: cardTitle(deckAt(i), x),
									text: x.reversed && x.reverse ? x.reverse : x.meaning,

									back: x.reversed,
								}))}
							/>
							<Evidence
								ids={
									q.deck === "tarot" || q.deck === "lenormand"
										? [q.deck]
										: ["original"]
								}
								v={v}
								system={q.deck}
							/>
						</>
					)}
				</section>
			)}
		</>
	);
}
