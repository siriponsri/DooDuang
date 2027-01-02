import { useState } from "react";
import { Emblem } from "./Emblem";
import { Evidence } from "./Evidence";
import { cardTitle } from "./cardNames";
import { Story } from "./Story";
import { spreadDecks as four } from "./deckSizes";
import { contentEdition, deckNames, sourceEdition } from "./catalog";
import type { RequestData } from "./config";
import type { Receipt } from "./client";

export function CardResult({ q, r, subject, summary, readingId }: {
	q: RequestData;
	r: Receipt;
	subject: string | undefined;
	summary: string;
	readingId: string;
}) {
	const [shown, showFace] = useState(0);
	const v = r.version;
	const deckAt = (index: number) => (q.picks ? four[index] : q.deck);
	const meaning = (card: Receipt["cards"][number]) =>
		card.reversed && card.reverse ? card.reverse : card.meaning;
	const ref = (system_id: string, rule_id: string, id: string) => ({
		system_id, rule_id, id, source_id: "DD-ORIGINAL", school_id: "creative", content_version: contentEdition,
	});
	return (
		<>
			{q.deck && r.cards.length > 0 && (
				<section className="cards-report" id="deck">
					{!q.picks && (
						<h2>{q.deck === "custom" ? r.credit : deckNames[q.deck]}</h2>
					)}
					{q.picks && (
						<div className="spread-result">
							{subject && (
								<>
									<small>คำแนะนำตามหัวข้อที่ถาม</small>
									<p className="verdict">{summary}</p>
									<details>
										<summary>ที่มาของคำแนะนำ</summary>
										<small>
											{Object.values(
												ref(
													"reflection",
													"reflection.situation.v1",
													readingId,
												),
											).join(" / ")}
										</small>
									</details>
								</>
							)}
							<div className="reading-room">
								<div className="hand">
									<h2>ไพ่ทั้งสี่ใบ</h2>
									<p>แตะไพ่เพื่ออ่านทีละใบ</p>
									<div className="spread-faces">
										{r.cards.map((card, i) => (
											<a
												key={card.id}
												href={"#face" + i}
												aria-controls={"face" + i}
												aria-current={shown === i ? "true" : undefined}
												onClick={(e) => {
													e.preventDefault();
													showFace(i);
													requestAnimationFrame(() => {
														const panel = document.getElementById("face" + i);
														if (
															panel &&
															panel.getBoundingClientRect().bottom > innerHeight
														)
															panel.scrollIntoView({
																block: "nearest",
																behavior: "instant",
															});
													});
												}}
												style={{ animationDelay: i * 90 + "ms" }}
											>
												<small>{deckNames[four[i]]}</small>
												<Emblem id={card.id} reversed={!!card.reversed} />
												<b>{cardTitle(four[i], card)}</b>
												{card.reversed && <small>กลับหัว</small>}
											</a>
										))}
									</div>
								</div>
								<div className="card-copy" aria-live="polite">
									{r.cards.map((card, i) => (
										<div
											hidden={i !== shown}
											className="perspective"
											key={card.id}
											id={"face" + i}
										>
											<h3>
												{
													[
														"ประเด็นหลัก",
														"สิ่งที่ควรสังเกต",
														"แนวทางรับมือ",
														"ท่าทีที่เหมาะสม",
													][i]
												}{" "}
												<small>
													{cardTitle(four[i], card)}
													{card.reversed ? " กลับหัว" : ""}
												</small>
											</h3>
											<p>{meaning(card)}</p>
											<div className="turn-card">
												<span>ใบที่ {i + 1} จาก 4</span>
												<button
													type="button"
													onClick={() => {
														const next = (i + 1) % 4;
														showFace(next);
														requestAnimationFrame(() =>
															document
																.querySelector<HTMLButtonElement>(
																	"#face" + next + " .turn-card button",
																)
																?.focus({ preventScroll: true }),
														);
													}}
												>
													{i === 3 ? "กลับไปใบแรก" : "อ่านใบถัดไป"}
												</button>
											</div>
											<Evidence
												ids={
													i === 0
														? ["tarot", "original"]
														: i === 1
															? ["lenormand", "original"]
															: ["original"]
												}
												v={v}
												system={four[i]}
											/>{" "}
										</div>
									))}
								</div>
							</div>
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
