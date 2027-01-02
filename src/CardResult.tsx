import "./card-result.css";
import { Phrases } from "./Phrases";
import { TarotCard } from "./TarotCard";
import { askTopics } from "./catalog";
import type { Receipt } from "./client";
import { cardTitle } from "./cardNames";
import type { RequestData } from "./config";
import { overall, positions, predict } from "./predictions";

export function CardResult({ q, r }: { q: RequestData; r: Receipt }) {
	const cards = r.cards.map((card, i) => ({
		id: card.id,
		reversed: !!card.reversed,
		name: cardTitle("tarot", card) + (card.reversed ? " กลับหัว" : ""),
		...predict(card.id, !!card.reversed, q.topic, i, q.day, r.readings),
	}));
	const day = new Date(q.day).toLocaleDateString("th-TH", {
		dateStyle: "long",
		timeZone: "UTC",
	});
	return (
		<article className="tr-result">
			<header className="tr-head">
				<p>
					{q.topic === "today" ? "ภาพรวมของคุณ" : "เรื่อง" + askTopics[q.topic].replace(/^เรื่อง/, "")}{" "}
					เปิดไพ่เมื่อ {day}
				</p>
				<h1><Phrases>{overall(cards.map((x) => x.tone))}</Phrases></h1>
			</header>
			<ol className="tr-line">
				{cards.map((x, i) => (
					<li key={x.id}>
						<div className="tr-card">
							<TarotCard id={x.id} reversed={x.reversed} />
						</div>
						<div className="tr-when">
							<span>{positions[i]}</span>
							<b>{x.date}</b>
						</div>
						<h2><Phrases>{x.gist}</Phrases></h2>
						<p className="tr-text"><Phrases>{x.text}</Phrases></p>
						<dl>
							<div>
								<dt>ระวัง</dt>
								<dd><Phrases>{x.watch}</Phrases></dd>
							</div>
							<div>
								<dt>ควรทำ</dt>
								<dd><Phrases>{x.act}</Phrases></dd>
							</div>
						</dl>
						<p className="tr-name">{x.name}</p>
					</li>
				))}
			</ol>
			<details className="tr-source">
				<summary>คำทำนายนี้มาจากไหน</summary>
				<p>
					ความหมายหลักของไพ่ยึดตามหนังสือ{" "}
					<a href="https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3">
						The Pictorial Key to the Tarot
					</a>{" "}
					ของ A. E. Waite แล้วเขียนใหม่เป็นคำทำนายภาษาไทย
				</p>
				<p>
					เหตุการณ์กับวันที่เป็นวิธีของเว็บนี้เอง ในตำราไม่มี
					วันที่ได้จากลำดับของไพ่ในสำรับกับตำแหน่งที่วาง นับจากวันที่เปิดไพ่
				</p>
				{cards.some((x) => x.id === "cups-02" && x.reversed) && (
					<p>สองถ้วยกลับหัว ตำราไม่ได้ให้ความหมายไว้ คำทำนายใบนี้เว็บเขียนขึ้นเองทั้งหมด</p>
				)}
			</details>
		</article>
	);
}
