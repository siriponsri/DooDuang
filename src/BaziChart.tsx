import type { CSSProperties, ReactElement } from "react";
import "./bazi-chart.css";
import type { bazi } from "./engines";

export type BaziChartProps = { chart: ReturnType<typeof bazi> };

// Thai readings for the 60 sexagenary characters and the ten gods.
// Values are exactly: stems "<thai reading> <element><polarity>",
// branches "<thai reading> <animal> <element>", so helpers can split them.
export const stems: Record<string, string> = {
	甲: "เจี่ย ไม้หยาง",
	乙: "อี่ ไม้หยิน",
	丙: "ปิ่ง ไฟหยาง",
	丁: "ติง ไฟหยิน",
	戊: "อู้ ดินหยาง",
	己: "จี่ ดินหยิน",
	庚: "เกิง ทองหยาง",
	辛: "ซิน ทองหยิน",
	壬: "เหริน น้ำหยาง",
	癸: "กุ่ย น้ำหยิน",
};
export const branches: Record<string, string> = {
	子: "จื่อ หนู น้ำ",
	丑: "โฉ่ว วัว ดิน",
	寅: "อิ๋น เสือ ไม้",
	卯: "เหม่า กระต่าย ไม้",
	辰: "เฉิน มังกร ดิน",
	巳: "ซื่อ งู ไฟ",
	午: "อู่ ม้า ไฟ",
	未: "เว่ย แพะ ดิน",
	申: "เซิน ลิง ทอง",
	酉: "โหย่ว ไก่ ทอง",
	戌: "ซวี สุนัข ดิน",
	亥: "ไฮ่ หมู น้ำ",
};
export const elements: Record<string, string> = {
	木: "ไม้",
	火: "ไฟ",
	土: "ดิน",
	金: "ทอง",
	水: "น้ำ",
};
// The ten gods read only as a relation to the day stem.
export const tenGods: Record<string, string> = {
	比肩: "ธาตุเดียวกัน ขั้วเดียวกัน",
	劫财: "ธาตุเดียวกัน ต่างขั้ว",
	食神: "ธาตุที่ธาตุวันเกิดก่อให้เกิด ขั้วเดียวกัน",
	伤官: "ธาตุที่ธาตุวันเกิดก่อให้เกิด ต่างขั้ว",
	偏财: "ธาตุที่ธาตุวันเกิดควบคุม ขั้วเดียวกัน",
	正财: "ธาตุที่ธาตุวันเกิดควบคุม ต่างขั้ว",
	七杀: "ธาตุที่ควบคุมธาตุวันเกิด ขั้วเดียวกัน",
	正官: "ธาตุที่ควบคุมธาตุวันเกิด ต่างขั้ว",
	偏印: "ธาตุที่ก่อให้เกิดธาตุวันเกิด ขั้วเดียวกัน",
	正印: "ธาตุที่ก่อให้เกิดธาตุวันเกิด ต่างขั้ว",
	日主: "ธาตุวันเกิด",
};

const zhElement = (thaiPair: string) =>
	Object.keys(elements).find((z) => thaiPair.startsWith(elements[z])) ?? "";
const stemElement = (s: string) => zhElement((stems[s] ?? "").split(" ")[1] ?? "");
const branchElement = (b: string) => zhElement((branches[b] ?? "").split(" ")[2] ?? "");

const order = ["木", "火", "土", "金", "水"];
// Element icons: one stroke weight, no fill, drawn on a 24 grid.
const glyphs: Record<string, string> = {
	木: "M12 21V6", // trunk
	火: "M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z",
	土: "M5 19h14M12 5v9M8 14h8",
	金: "M7 8h10l-2 4h-6l-2-4zM9 16h6",
	水: "M4 9c2-2 4-2 6 0s4 2 6 0M4 15c2-2 4-2 6 0s4 2 6 0",
};
const extra: Record<string, string> = { 木: "M12 12l4-4M12 15l-4-4" };

function ElementIcon({ zh }: { zh: string }) {
	return (
		<svg
			className="bazi-icon"
			viewBox="0 0 24 24"
			aria-hidden="true"
			focusable="false"
		>
			<path d={glyphs[zh]} />
			{extra[zh] ? <path d={extra[zh]} /> : null}
		</svg>
	);
}

const pillarNames = ["ปี", "เดือน", "วัน", "เวลา"];

function Pillar({
	name,
	row,
	day,
	known,
	i,
}: {
	name: string;
	row: string[];
	day: boolean;
	known: boolean;
	i: number;
}) {
	const anim = { style: { "--bi": i } as CSSProperties };
	const cls = `bazi-pillar${day ? " bazi-day" : ""}`;
	if (!known)
		return (
			<section
				{...anim}
				className={cls}
				aria-label={`เสา${name} ไม่ทราบเวลาเกิด`}
			>
				<span className="bazi-role">{name}</span>
				<span className="bazi-outline">ไม่ทราบเวลาเกิด</span>
			</section>
		);
	if (row.length === 0)
		return (
			<section
				{...anim}
				className={cls}
				aria-label={`เสา${name} อยู่ช่วงเปลี่ยนสารท`}
			>
				<span className="bazi-role">{name}</span>
				<span className="bazi-outline">อยู่ช่วงเปลี่ยนสารท</span>
			</section>
		);
	const stem = row[0][0];
	const branch = row[0][1];
	const stemNote = stems[stem] ?? "";
	const branchNote = branches[branch] ?? "";
	const aria =
		`เสา${name}${day ? " ธาตุวันเกิด" : ""} ` +
		`${stem} ${stemNote} ${branch} ${branchNote}`;
	return (
		<section {...anim} className={cls} aria-label={aria}>
			<span className="bazi-role">{name}</span>
			<span className="bazi-char" lang="zh">
				{stem}
			</span>
			<span className="bazi-note">{stemNote}</span>
			{day && <span className="bazi-tag">ธาตุวันเกิด</span>}
			<span className="bazi-char" lang="zh">
				{branch}
			</span>
			<span className="bazi-note">{branchNote}</span>
		</section>
	);
}

function Squares({ zh, n, max }: { zh: string; n: number; max: number }) {
	const out: ReactElement[] = [];
	for (let k = 0; k < max; k++)
		out.push(
			<span
				key={`${zh}${out.length}`}
				className={`bazi-sq${k < n ? " bazi-on" : ""}`}
			/>,
		);
	return (
		<span className="bazi-squares" aria-hidden="true">
			{out}
		</span>
	);
}

export default function BaziChart({ chart }: BaziChartProps) {
	const knownTime = chart.rows.length > 3;
	const filled = chart.rows.filter((r) => r.length > 0);
	const count: Record<string, number> = {};
	for (const zh of order) count[zh] = 0;
	for (const row of filled)
		for (const ch of row[1]) if (ch in count) count[ch] += 1;
	const max = filled.length * 2 || 8;
	return (
		<div className="bazi">
			<div className="bazi-pillars">
				{pillarNames.map((name, i) => (
					<Pillar
						key={name}
						i={i}
						name={name}
						row={chart.rows[i] ?? []}
						day={i === 2}
						known={knownTime || i < 3}
					/>
				))}
			</div>
			<div className="bazi-count">
				{order.map((zh) => (
					<div className="bazi-el" key={zh}>
						<ElementIcon zh={zh} />
						<span className="bazi-elname">
							{elements[zh]} <span lang="zh">{zh}</span>
						</span>
						<Squares zh={zh} n={count[zh]} max={max} />
						<span className="bazi-num">{count[zh]}</span>
					</div>
				))}
			</div>
			<p className="bazi-cap">นับจากอักษรในตารางด้านบน</p>
			{chart.luck.length > 0 && (
				<div className="bazi-luck">
					<p className="bazi-h">เริ่มรอบสิบปี</p>
					<ol>
						{chart.luck.map((entry) => {
							const [year, gz] = entry.split(" ");
							const stem = gz[0];
							const branch = gz[1];
							const note = branches[branch] ?? "";
							const tokens = note.split(" ");
							return (
								<li
									key={entry}
									aria-label={`พ.ศ. ${Number(year) + 543} ${stem} ${stems[stem] ?? ""} ${branch} ${note}`}
								>
									<span className="bazi-be">พ.ศ. {Number(year) + 543}</span>
									<span className="bazi-luckgz" lang="zh">
										{gz}
									</span>
									<span className="bazi-note">
										{tokens[1]} {elements[stemElement(stem)]}{" "}
										{elements[branchElement(branch)]}
									</span>
								</li>
							);
						})}
					</ol>
				</div>
			)}
			<details className="bazi-more">
				<summary>ธาตุแฝงและสิบเทพ</summary>
				{filled.map((row, i) => {
					const stem = row[0][0];
					const hidden = row[2] ? row[2].split(" ") : [];
					const gods = row[4] ? row[4].split(" ") : [];
					const pillarIndex = chart.rows.indexOf(row);
					const name = pillarNames[pillarIndex] ?? pillarNames[i];
					return (
						<div className="bazi-ledger" key={`${row[0]}-${name}`}>
							<p className="bazi-lh">
								เสา{name} <span lang="zh">{row[0]}</span>
							</p>
							<table>
								<thead>
									<tr>
										<th scope="col">อักษร</th>
										<th scope="col">ธาตุ</th>
										<th scope="col">สิบเทพเทียบกับวันเกิด</th>
									</tr>
								</thead>
								<tbody>
									<tr>
										<td>
											<span lang="zh">{stem}</span>{" "}
											{(stems[stem] ?? "").split(" ")[0]}
										</td>
										<td>{elements[stemElement(stem)]}</td>
										<td>
											<span lang="zh">{row[3]}</span>{" "}
											{tenGods[row[3]] ?? ""}
										</td>
									</tr>
									{hidden.map((h, j) => (
										<tr key={`${row[0]}${h}`}>
											<td>
												<span lang="zh">{h}</span>{" "}
												{(stems[h] ?? "").split(" ")[0]}
											</td>
											<td>{elements[stemElement(h)]}</td>
											<td>
												<span lang="zh">{gods[j]}</span> {tenGods[gods[j]] ?? ""}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					);
				})}
			</details>
		</div>
	);
}
