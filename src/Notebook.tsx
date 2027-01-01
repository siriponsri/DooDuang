import { useState, useEffect } from "react";
import {
	listPages,
	savePage,
	readPage,
	removePages,
	prefix,
	type Page,
} from "./savedText";

const error = "เบราว์เซอร์ไม่อนุญาตให้ใช้พื้นที่เก็บข้อมูล หรือพื้นที่ไม่พอ";
export function KeepPage({ page }: { page: Page }) {
	const [status, set] = useState("");
	return (
		<details className="keep-page">
			<summary>เก็บคำอ่านไว้ดูภายหลัง</summary>
			<p>
				เก็บข้อความ ไพ่ และเรื่องที่เลือกไว้ในเบราว์เซอร์นี้จนกว่าจะลบ เปิดอ่านได้ฟรีจากหน้าแรก
				โดยไม่เก็บคำถามที่พิมพ์ วันเกิด หรือผังแบบโต้ตอบ
			</p>
			<p>
				หากใส่วันเกิด สำเนาจะมีผลที่คำนวณจากวันเกิด เช่น เลขประจำวัน
				คนอื่นที่ใช้เบราว์เซอร์เดียวกันอ่านได้ หากใช้เครื่องร่วมกันควรข้ามขั้นนี้
			</p>
			<button
				type="button"
				disabled={status === "saved"}
				onClick={() => {
					try {
						savePage(localStorage, page);
						set("saved");
					} catch {
						set("error");
					}
				}}
			>
				บันทึกในเครื่องนี้
			</button>
			<p role="status">
				{status === "saved"
					? "บันทึกแล้ว เปิดที่คำอ่านที่บันทึกไว้บนหน้าแรก"
					: status === "error"
						? error
						: ""}
			</p>
		</details>
	);
}

export function Notebook() {
	const [keys, update] = useState<string[]>([]);
	const [failed, fail] = useState(false);
	const [current, open] = useState<{ key: string; page: Page | null }>();
	const [confirm, ask] = useState<string>();
	useEffect(() => {
		function refresh(e?: StorageEvent) {
			if (e?.key && !e.key.startsWith(prefix)) return;
			try {
				update(listPages(localStorage));
				open(undefined);
				ask(undefined);
				fail(false);
			} catch {
				fail(true);
			}
		}
		refresh();
		window.addEventListener("storage", refresh);
		return () => window.removeEventListener("storage", refresh);
	}, []);
	if (!keys.length) return null;
	function remove(key: string) {
		try {
			removePages(localStorage, key === "all" ? keys : [key]);
			update(listPages(localStorage));
			open(undefined);
			ask(undefined);
			fail(false);
		} catch {
			fail(true);
		}
	}
	return (
		<section className="shelf notebook">
			<details>
				<summary>คำอ่านที่บันทึกไว้ในเครื่อง ({keys.length})</summary>
				<p>อ่านซ้ำฟรี เลือกฉบับที่ต้องการอ่าน</p>
				{keys.map((key, i) => {
					let page: Page | null;
					try {
						page = readPage(localStorage, key);
					} catch {
						page = null;
					}
					const label = page ? page.title + " " + page.date : "รายการที่อ่านไม่ได้";
					const active = current?.key === key;
					return (
						<div key={key}>
							<div className="notebook-entry">
								<button
									type="button"
									disabled={!page}
									aria-expanded={active}
									onClick={() => {
										open(active ? undefined : { key, page });
										ask(undefined);
									}}
								>
									<span>
										{page?.title ?? label} ฉบับที่ {keys.length - i}
									</span>
									{page && <small>{page.date}</small>}
								</button>
								<button
									type="button"
									aria-label={"ลบ " + label + " ฉบับที่ " + (keys.length - i)}
									onClick={() => ask(key)}
								>
									ลบ
								</button>
							</div>
							{confirm === key && (
								<Confirm
									all={false}
									cancel={() => ask(undefined)}
									accept={() => remove(key)}
								/>
							)}
							{active && current.page && (
								<article>
									<h3>{current.page.title}</h3>
									{current.page.passages.map((p, index) => (
										<div key={String(index)}>
											<h4>{p.title}</h4>
											<p>{p.body}</p>
										</div>
									))}
									<details>
										<summary>ที่มาของฉบับที่บันทึก</summary>
										<p>{current.page.edition}</p>
										{current.page.passages.map((p, index) => (
											<p key={String(index)}>
												{p.title}{" "}
												{p.legacy && <small>ที่มาตามฉบับเดิม {p.legacy}</small>}
												{p.references.map((r) => (
													<small key={r.rule_id + r.id}>
														แหล่ง {r.source_id} ระบบ {r.system_id} สำนัก{" "}
														{r.school_id} กฎ {r.rule_id} ฉบับ {r.content_version}{" "}
														รายการ {r.id}
													</small>
												))}
											</p>
										))}
									</details>
								</article>
							)}
						</div>
					);
				})}
				{keys.length > 1 && (
					<button type="button" onClick={() => ask("all")}>
						ลบคำอ่านที่บันทึกทั้งหมด
					</button>
				)}
				{confirm === "all" && (
					<Confirm
						all
						cancel={() => ask(undefined)}
						accept={() => remove("all")}
					/>
				)}
				{failed && <p role="alert">{error}</p>}
			</details>
		</section>
	);
}
function Confirm({
	all,
	cancel,
	accept,
}: {
	all: boolean;
	cancel: () => void;
	accept: () => void;
}) {
	return (
		<div>
			<p>
				{all ? "ลบคำอ่านที่บันทึกทั้งหมดในเครื่องนี้ไหม" : "ลบคำอ่านฉบับนี้ไหม"}{" "}
				เมื่อลบแล้วจะกู้คืนไม่ได้
			</p>
			<div className="actions">
				<button type="button" onClick={cancel}>
					ยกเลิก
				</button>
				<button type="button" onClick={accept}>
					ยืนยันลบ
				</button>
			</div>
		</div>
	);
}
