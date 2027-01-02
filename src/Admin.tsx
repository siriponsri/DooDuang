import { Workshop, RuleCondition, Library } from "./WorkshopUI";
import { RuleFiles } from "./RuleFiles";
import { ReadingEditor } from "./ReadingEditor";
import { readingError } from "./readings";
import { credential } from "./credential";
import { draftLimit, ownerStatement } from "./policy";
import { useState, useCallback, useEffect } from "react";
import { api } from "./client";
import {
	type Config,
	type Step,
	makeStep,
	fields,
	variants,
	providers,
	custom,
	type Provider,
} from "./config";
import { systems, topics, sources } from "./catalog";
type Studio = {
	typhoonLab: boolean;
	active: Config;
	draft: Config;
	csrf: string;
	email: string;
	id: number;
	generation: number;
	testedScope: string | null;
	history: { id: number; created: number; author: string }[];
	metrics: {
		day: string;
		total: number;
		fallback: number;
		helpful: number;
		other: number;
	}[];
	logs: { id: string; trace: string; revision: number }[];
	routes: {
		id: Provider;
		allowed: boolean;
		present: boolean;
		secret: string;
	}[];
	spent: number;
};
const labels = [
	"คำทำนาย",
	"ขั้นตอน",
	"ผู้ให้บริการ",
	"คลังความรู้",
	"ทดลองโมเดล",
	"สิทธิ์และบันทึก",
];
const roleLabel = {
	draft: "ร่าง",
	review: "ตรวจ",
	polish: "เกลา",
	translate: "แปล",
	safety_check: "ตรวจความปลอดภัย",
};
const names = {
	general: "เปิดไพ่สี่สำรับ",
	overview: "ภาพรวม",
	single: "วิธีเดียวแบบเดิม",
};
function options(obj: Record<string, string>) {
	return Object.entries(obj).map(([k, v]) => (
		<option key={k} value={k}>
			{v}
		</option>
	));
}
function list(items: readonly string[]) {
	return items.map((x) => <option key={x}>{x}</option>);
}
export default function Admin() {
	const [s, load] = useState<Studio>(),
		[c, set] = useState<Config>(),
		[busy, wait] = useState(false),
		[msg, tell] = useState(""),
		[tab, pick] = useState(0),
		[mode, choose] = useState<keyof typeof names>("general"),
		[target, select] = useState(0),
		[scope, publishScope] = useState("all"),
		[test, report] = useState(""),
		[json, edit] = useState(""),
		[filter, search] = useState(""),
		[models, check] = useState<string[]>([]),
		[job, rate] = useState(""),
		[role, setRole] = useState<Step["role"]>("review");
	const dirty = !!s && JSON.stringify(s.draft) !== JSON.stringify(c);
	const tested = !!s && s.testedScope === scope;
	const refresh = useCallback(async () => {
		const x = await api<Studio>("admin/state");
		load(x);
		set(x.draft);
		select(x.id);
	}, []);
	useEffect(() => {
		refresh().catch(() => {
			history.replaceState(null, "", "/admin/login");
		});
	}, [refresh]);
	useEffect(() => {
		function warn(e: BeforeUnloadEvent) {
			e.preventDefault();
			e.returnValue = true;
		}
		if (dirty) window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);
	async function act(f: () => Promise<void>) {
		if (busy) return;
		wait(true);
		tell("");
		try {
			await f();
		} catch (e) {
			tell(e instanceof Error ? e.message : "ทำรายการไม่ได้");
		} finally {
			wait(false);
		}
	}
	if (!s || !c)
		return (
			<div className="login">
				<h1>ผู้ดูแลระบบ</h1>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						const data = Object.fromEntries(new FormData(e.currentTarget));
						act(async () => {
							const email = String(data.email);
							await api("login", {
								email,
								password: await credential(email, String(data.password)),
							});
							await refresh();
							history.replaceState(null, "", "/admin");
						});
					}}
				>
					<label>
						อีเมล
						<input type="email" name="email" required autoComplete="username" />
					</label>
					<label>
						รหัสผ่าน
						<input
							type="password"
							name="password"
							required
							autoComplete="current-password"
						/>
					</label>
					<button type="submit" className="primary" disabled={busy}>
						เข้าสู่ระบบ
					</button>
					<p role="alert">{msg}</p>
				</form>
			</div>
		);
	const change = (x: Partial<Config>) => {
		set({ ...c, ...x });
		report("");
	};
	const post = <T,>(url: string, data: unknown) =>
		api<T>("admin/" + url, data, s.csrf);
	const action = (action: string, password?: string) =>
		act(async () => {
			const r = await post<{
				traces: unknown;
				passed: boolean;
				local: { passed: boolean }[];
			}>("change", {
				action,
				generation: s.generation,
				scope,
				body: action === "save" ? c : undefined,
				password: password ? await credential(s.email, password) : undefined,
				target,
				statement: action === "approve" ? ownerStatement : undefined,
			});
			await refresh();
			report(r.traces ? JSON.stringify(r.traces, null, 2) : "");
			tell(
				(
					{
						approve: "รับรองที่มาแล้ว ทดสอบร่างได้เลย",
						save: "บันทึกร่างแล้ว",
						publish: "เผยแพร่แล้ว",
						rollback: "ย้อนกลับแล้ว",
						test: r.passed
							? `ทดสอบผ่านในขอบเขตที่เลือก ตรวจการทำงานในเครื่อง ${r.local?.length ?? 0} กรณี`
							: "ทดสอบไม่ผ่าน",
					} as Record<string, string>
				)[action],
			);
		});
	const addRule = (work = false) => {
		search("");
		pick(3);
		publishScope("all");
		change({
			rules: [
				...c.rules,
				{
					id: "km" + crypto.randomUUID(),
					system: "thai",
					topic: work ? "work" : "all",
					title: work ? "งานที่อยากลอง" : "บทชวนคิด",
					text: work ? "ลองเล่าถึงงานที่อยากทำให้คนที่ไว้ใจฟัง" : "ลองทบทวนสิ่งที่ทำได้วันนี้",
					section: "",
					source: "DD-ORIGINAL",
					rights: "original",
					verified: false,
				},
			],
		});
		requestAnimationFrame(() =>
			document
				.querySelector<HTMLElement>("[data-km-row]:last-of-type input")
				?.focus(),
		);
	};
	const incomplete = c.rules.find(
		(x) => !x.title.trim() || !x.text.trim() || x.section.trim().length < 8,
	);
	const deckInvalid =
		c.custom.length > 0 && !custom.safeParse(c.custom).success;
	const tooLarge =
		new TextEncoder().encode(
			JSON.stringify({
				action: "save",
				generation: s.generation,
				scope,
				body: c,
				target,
			}),
		).length > draftLimit;
	const badReadings = Object.entries(c.readings).filter(([key, text]) =>
		readingError(key, text),
	).length;
	const needsRights =
		c.rules.length > 0 ||
		c.custom.length > 0 ||
		Object.keys(c.readings).length > 0;
	const unsavable =
		!!incomplete || deckInvalid || tooLarge || badReadings > 0;
	const differs = (Object.keys(c) as (keyof Config)[]).filter(
		(k) => JSON.stringify(c[k]) !== JSON.stringify(s.active[k]),
	);
	// Runs the same save, attest, test and publish steps as the other tabs, for the whole draft.
	const release = (password: string) =>
		act(async () => {
			const secret = await credential(s.email, password);
			const step = (action: string, x = {}) =>
				post<{ passed?: boolean }>("change", {
					action,
					generation: s.generation + 1,
					scope: "all",
					...x,
				});
			await step("save", { generation: s.generation, body: c });
			try {
				if (needsRights)
					await step("approve", { password: secret, statement: ownerStatement });
				if (!(await step("test")).passed)
					throw Error("ทดสอบร่างไม่ผ่าน หน้าเว็บยังใช้ข้อความเดิม");
				await step("publish", { password: secret });
			} finally {
				await refresh();
			}
			tell("เผยแพร่แล้ว คนที่เปิดดวงตั้งแต่ตอนนี้จะเห็นข้อความใหม่");
		});
	const steps = c[mode];
	function replace(i: number, x: Partial<Step>) {
		change({ [mode]: steps.map((a, j) => (j === i ? { ...a, ...x } : a)) });
	}
	function move(i: number, n: number) {
		const a = steps.slice();
		a.splice(i + n, 0, ...a.splice(i, 1));
		change({ [mode]: a });
	}
	const updateRule = (i: number, x: Partial<Config["rules"][number]>) =>
		change({ rules: c.rules.map((r, j) => (i === j ? { ...r, ...x } : r)) });
	const lab = (pairs: string[]) =>
		act(async () => {
			const data = await post<{ id: string; results: unknown }>("lab", {
				models: pairs.map((x) => {
					const [id, model] = x.split("|");
					return { id, model };
				}),
			});
			report(JSON.stringify(data.results, null, 2));
			rate(data.id);
		});
	return (
		<div className="admin">
			<div className="actions">
				<h1>จัดการคำอ่าน</h1>
				<button
					type="button"
					onClick={() =>
						act(async () => {
							await post("logout", {});
							load(undefined);
							set(undefined);
							location.assign("/admin/login");
						})
					}
				>
					ออกจากระบบ
				</button>
			</div>
			<p>
				ใช้งานฉบับ {s.id}{" "}
				{dirty
					? "มีการแก้ไขที่ยังไม่บันทึก"
					: !differs.length
						? "ตรงกับหน้าเว็บทั้งหมด"
						: tested
							? "ร่างผ่านการทดสอบแล้ว"
							: "บันทึกและทดสอบก่อนเผยแพร่"}
			</p>
			<div className="actions">
				{labels.map((x, i) => (
					<button
						type="button"
						key={x}
						aria-pressed={tab === i}
						onClick={() => {
							pick(i);
							report("");
						}}
					>
						{x}
					</button>
				))}
			</div>
			{tab > 0 && tab < 5 && (
				<>
					<p>
						แท็บนี้เป็นของระบบคำอ่านชุดเดิม หน้าเว็บตอนนี้ไม่ได้แสดงแล้ว
						ถ้าจะแก้ข้อความที่ผู้อ่านเห็น ให้ใช้แท็บคำทำนาย
					</p>
					<div className="actions">
						<button
							type="button"
							disabled={busy || c.rules.length >= 60}
							onClick={() => addRule(true)}
						>
							เพิ่มคำอ่านเรื่องงานตามผัง
						</button>
						<button
							type="button"
							onClick={() =>
								document.getElementById("release-actions")?.scrollIntoView()
							}
						>
							ไปที่การเผยแพร่
						</button>
					</div>
				</>
			)}
			<fieldset disabled={busy}>
				{tab === 0 && (
					<>
						<ReadingEditor
							readings={c.readings}
							onChange={(readings) => change({ readings })}
						/>
						<section id="release-actions">
							<h2>เผยแพร่คำทำนาย</h2>
							{badReadings > 0 && (
								<p role="alert">
									ยังมี {badReadings} ช่องที่ต้องแก้ก่อน ดูเหตุผลได้ใต้ช่องนั้น
								</p>
							)}
							{tooLarge && (
								<p role="alert">
									ข้อความที่แก้รวมกันยาวเกินกว่าที่ระบบจะบันทึกได้ ลดบางช่องก่อน
								</p>
							)}
							{(incomplete || deckInvalid) && (
								<p role="alert">
									ร่างในแท็บคลังความรู้ยังไม่ครบ แก้ส่วนนั้นก่อนจึงจะเผยแพร่ได้
								</p>
							)}
							{differs.some((k) => k !== "readings") && (
								<p>
									ร่างนี้มีการตั้งค่าจากแท็บอื่นค้างอยู่ด้วย
									ถ้าเผยแพร่จะขึ้นหน้าเว็บไปพร้อมกัน
								</p>
							)}
							<p role="status">{msg}</p>
							<form
								onSubmit={(e) => {
									e.preventDefault();
									const pwd = String(
										new FormData(e.currentTarget).get("password"),
									);
									e.currentTarget.reset();
									release(pwd);
								}}
							>
								<label>
									ยืนยันรหัสผ่าน
									<input
										type="password"
										name="password"
										required
										autoComplete="current-password"
									/>
								</label>
								<p>การกดเผยแพร่ถือว่า {ownerStatement}</p>
								<div className="actions">
									<button
										type="submit"
										className="primary"
										disabled={unsavable || !differs.length}
									>
										เผยแพร่คำทำนาย
									</button>
									<button
										type="button"
										disabled={unsavable || !dirty}
										onClick={() => action("save")}
									>
										บันทึกเป็นร่างไว้ก่อน
									</button>
								</div>
							</form>
							<p>
								ถ้าต้องการย้อนทั้งชุดไปฉบับก่อนหน้า ให้เปิดแท็บสิทธิ์และบันทึก
								แล้วเลือกฉบับในส่วนก่อนเผยแพร่
							</p>
						</section>
					</>
				)}
				{tab === 1 && (
					<>
						<label>
							วิธีอ่าน
							<select
								value={mode}
								onChange={(e) => choose(e.target.value as typeof mode)}
							>
								{options(names)}
							</select>
						</label>
						<p>
							เริ่มจาก “มุมอ่านในเครื่อง” เลือกสิ่งที่อยากให้ผู้อ่านเห็น
							แล้วบันทึกร่างและกดทดสอบที่ท้ายหน้า
						</p>
						<details>
							<summary>แต่ละขั้นทำอะไร</summary>
							<p>
								ระบบคำนวณดวงและตรวจความปลอดภัยให้อัตโนมัติ ขั้นร่างเลือกมุมชวนคิด
								ขั้นตรวจเทียบกับตัวเลือกก่อนหน้า
								ขั้นเกลาและแปลเลือกจากข้อความภาษาไทยที่เตรียมไว้ เมื่อใช้ AI ระบบรับเฉพาะรหัส
								0, 1 หรือ 2 เท่านั้น
							</p>
						</details>
						{steps.map((x, i) => (
							<section key={x.uid}>
								<div className="actions">
									<b>
										{i + 1} {roleLabel[x.role]}
									</b>
									<label>
										<input
											type="checkbox"
											checked={x.enabled}
											onChange={(e) =>
												replace(i, { enabled: e.target.checked })
											}
										/>
										ใช้ขั้นนี้
									</label>
									<button
										type="button"
										disabled={!i}
										onClick={() => move(i, -1)}
									>
										เลื่อนขึ้น
									</button>
									<button
										type="button"
										disabled={i === steps.length - 1}
										onClick={() => move(i, 1)}
									>
										เลื่อนลง
									</button>
									<button
										type="button"
										onClick={() =>
											change({ [mode]: steps.filter((_, j) => j !== i) })
										}
									>
										ลบขั้น
									</button>
								</div>
								<div className="fields">
									<label>
										บทบาท
										<select
											value={x.role}
											onChange={(e) =>
												replace(i, { role: e.target.value as Step["role"] })
											}
										>
											{options(roleLabel)}
										</select>
									</label>
									<label>
										ผู้ให้บริการ
										<select
											value={x.provider}
											onChange={(e) => {
												const id = e.target.value as Provider;
												replace(i, { provider: id, model: providers[id][0] });
											}}
										>
											{list(
												s.routes
													.filter(
														(r) =>
															r.allowed &&
															r.present &&
															c.routes.some((v) => v.id === r.id && v.enabled),
													)
													.map((r) => r.id),
											)}
										</select>
									</label>
									<label>
										โมเดล
										<select
											value={x.model}
											onChange={(e) => replace(i, { model: e.target.value })}
										>
											{list(providers[x.provider])}
										</select>
									</label>
									<label>
										มุมอ่านในเครื่อง
										<select
											value={x.variant}
											onChange={(e) => replace(i, { variant: +e.target.value })}
										>
											{variants.map((v, j) => (
												<option key={v} value={j}>
													{v}
												</option>
											))}
										</select>
									</label>
								</div>
								<details>
									<summary>คำสั่ง เงื่อนไข และทางสำรอง</summary>
									<p>
										{x.provider === "template"
											? "ขั้นนี้ใช้มุมอ่านในเครื่อง คำสั่งด้านล่างจะมีผลเมื่อเลือกใช้โมเดลที่เปิดให้ใช้แล้วเท่านั้น"
											: "โมเดลเลือกมุมอ่านจากสามตัวเลือก คำสั่งนี้ไม่เปลี่ยนข้อความในคลัง"}
									</p>
									<label>
										คำสั่งสำหรับโมเดล
										<textarea
											value={x.prompt}
											onChange={(e) => replace(i, { prompt: e.target.value })}
										/>
									</label>
									<div className="actions">
										{fields.map((k) => (
											<button
												type="button"
												key={k}
												onClick={() =>
													replace(i, { prompt: x.prompt + " {{" + k + "}}" })
												}
											>
												{k}
											</button>
										))}
									</div>
									<div className="fields">
										<label>
											ทำขั้นตอนนี้เมื่อผลขั้นก่อนหน้าเป็น
											<select
												value={x.when}
												onChange={(e) =>
													replace(i, { when: e.target.value as Step["when"] })
												}
											>
												{options({
													always: "ทุกครั้ง",
													passed: "ขั้นก่อนผ่าน",
													failed: "ขั้นก่อนไม่ผ่าน",
												})}
											</select>
										</label>
										<label>
											เมื่อผิดพลาด
											<select
												value={x.onError}
												onChange={(e) =>
													replace(i, {
														onError: e.target.value as Step["onError"],
													})
												}
											>
												{options({
													template: "ใช้ข้อความในคลัง",
													next: "ไปขั้นต่อไป",
													fallback: "สลับผู้ให้บริการ",
												})}
											</select>
										</label>
										<label>
											สำรอง
											<select
												value={x.fallback}
												onChange={(e) =>
													replace(i, { fallback: e.target.value as Provider })
												}
											>
												{list(
													s.routes
														.filter(
															(r) =>
																r.allowed &&
																r.present &&
																c.routes.some(
																	(v) => v.id === r.id && v.enabled,
																),
														)
														.map((r) => r.id),
												)}
											</select>
										</label>
										{(
											["attempts", "timeout", "tokens", "temperature"] as const
										).map((k) => (
											<label key={k}>
												{
													{
														attempts: "จำนวนครั้งที่ลอง",
														timeout: "รอได้กี่มิลลิวินาที",
														tokens: "โทเคนสูงสุด",
														temperature: "ความหลากหลาย 0 ถึง 1",
													}[k]
												}
												<input
													type="number"
													value={x[k]}
													step="any"
													onChange={(e) => replace(i, { [k]: +e.target.value })}
												/>
											</label>
										))}
									</div>
								</details>
							</section>
						))}
						<div className="actions">
							<label>
								ขั้นใหม่
								<select
									value={role}
									onChange={(e) => setRole(e.target.value as Step["role"])}
								>
									{options(roleLabel)}
								</select>
							</label>
							<button
								type="button"
								disabled={steps.length >= 6}
								onClick={() =>
									change({
										[mode]: [
											...steps,
											{ ...makeStep(role), uid: crypto.randomUUID() },
										],
									})
								}
							>
								เพิ่มขั้น
							</button>
						</div>
						<p>ระบบตรวจผลสุดท้ายทุกครั้ง ปิดขั้นนี้ไม่ได้</p>
					</>
				)}
				{tab === 2 &&
					s.routes.map((r, i) => {
						const row = c.routes[i];
						return (
							<section key={r.id}>
								<h3>{r.id}</h3>
								<p>
									{r.secret || "ในเครื่อง"}{" "}
									{r.present ? "พร้อมเชื่อมต่อ" : "ยังไม่ได้ตั้งค่า"}{" "}
									{r.allowed ? "เปิดให้เลือก" : "รอยืนยันสิทธิ์ฟรี"}{" "}
									{providers[r.id].join(", ")}
								</p>
								{r.id === "workers_ai" && (
									<p>
										ส่งเฉพาะหัวข้อและรหัสผลที่ผู้ใช้อนุญาต จำกัดไม่เกิน 30 คำขอต่อวันทั้งระบบ
										หากเชื่อมต่อไม่ได้หรือเกินงบจะใช้ข้อความในคลัง
									</p>
								)}
								{i !== 0 && (
									<>
										<label>
											<input
												type="checkbox"
												disabled={!r.present || !r.allowed}
												checked={row.enabled}
												onChange={(e) =>
													change({
														routes: c.routes.map((a) =>
															a.id === r.id
																? { ...a, enabled: e.target.checked }
																: a,
														),
													})
												}
											/>
											เปิดใช้
										</label>
										<div className="fields">
											{(["rpm", "rpd"] as const).map((k) => (
												<label key={k}>
													{k === "rpm" ? "คำขอต่อนาที" : "คำขอต่อวัน"}
													<input
														type="number"
														value={row[k]}
														onChange={(e) =>
															change({
																routes: c.routes.map((a) =>
																	a.id === r.id
																		? { ...a, [k]: +e.target.value }
																		: a,
																),
															})
														}
													/>
												</label>
											))}
										</div>
										<button
											type="button"
											disabled={!s.active.routes[i].enabled}
											onClick={() => lab([r.id + "|" + providers[r.id][0]])}
										>
											ทดสอบการเชื่อมต่อ
										</button>
									</>
								)}
							</section>
						);
					})}
				{tab === 3 && (
					<>
						<Library />
						<RuleFiles
							draft={c.rules}
							active={s.active.rules}
							revision={s.id}
							apply={(rules) => {
								change({ rules });
								search("");
								publishScope("all");
							}}
						/>
						<details>
							<summary>แหล่งคำนวณที่ใช้</summary>
							{Object.values(sources).map((x) => (
								<p key={x[0]}>
									<a href={x[4]}>{x[1]}</a> {x[5]} ({x[6]})
								</p>
							))}
						</details>
						<label>
							ค้นหาหัวข้อหรือศาสตร์
							<input value={filter} onChange={(e) => search(e.target.value)} />
						</label>
						{c.rules.map(
							(x, i) =>
								Object.values(x).join(" ").includes(filter) && (
									<section data-km-row="" key={x.id}>
										<div className="fields">
											<label>
												ศาสตร์
												<select
													value={x.system}
													onChange={(e) =>
														updateRule(i, {
															system: e.target.value as typeof x.system,
															value: undefined,
															verified: false,
														})
													}
												>
													{options({ ...systems, glossary: "คำศัพท์" })}
												</select>
											</label>
											<label>
												หัวข้อ
												<select
													value={x.topic}
													onChange={(e) =>
														updateRule(i, {
															topic: e.target.value as typeof x.topic,
															verified: false,
														})
													}
												>
													{options({ ...topics, all: "ทุกเรื่อง" })}
												</select>
											</label>
										</div>
										<RuleCondition
											rule={x}
											set={(value) => updateRule(i, { value, verified: false })}
										/>
										{(["title", "text", "section"] as const).map((k) => (
											<label key={k}>
												{
													{
														title: "ชื่อ",
														text: "บทชวนคิดที่เขียนเอง",
														section: "ผู้เขียนและตำแหน่งอ้างอิง",
													}[k]
												}
												<input
													value={x[k]}
													placeholder={
														k === "section"
															? "ชื่อผู้เขียนและชื่อบท (อย่างน้อย 8 ตัวอักษร)"
															: undefined
													}
													onChange={(e) =>
														updateRule(i, {
															[k]: e.target.value,
															verified: false,
														})
													}
												/>
											</label>
										))}
										<label>
											<input
												type="checkbox"
												checked={x.verified}
												onChange={(e) =>
													updateRule(i, { verified: e.target.checked })
												}
											/>
											ตรวจสิทธิ์และยืนยันว่าเขียนเอง
										</label>
										<button
											type="button"
											onClick={() =>
												change({ rules: c.rules.filter((_, j) => i !== j) })
											}
										>
											ลบรายการ
										</button>
									</section>
								),
						)}
						<button
							type="button"
							disabled={c.rules.length >= 60}
							onClick={() => addRule()}
						>
							เพิ่มบทอ่านหรือคำศัพท์
						</button>
						<h3>สำรับที่เขียนเอง</h3>
						<label>
							เครดิตและที่มา
							<input
								value={c.credit}
								onChange={(e) => change({ credit: e.target.value })}
							/>
						</label>
						<p>
							กรอกชื่อไพ่และคำอ่านของคุณอย่างน้อย 5 ใบ ใช้ชื่อที่แยกกันได้
							และระบุเครดิตก่อนรับรองที่มา
						</p>
						{c.custom.map((card, i) => (
							<div className="fields" key={card.id}>
								{(["name", "meaning"] as const).map((k) => (
									<label key={k}>
										{k === "name" ? "ชื่อไพ่" : "คำอ่านไพ่"}ใบที่ {i + 1}
										<input
											value={card[k]}
											maxLength={400}
											onChange={(e) =>
												change({
													custom: c.custom.map((v, j) =>
														i === j ? { ...v, [k]: e.target.value } : v,
													),
												})
											}
										/>
									</label>
								))}
								<button
									type="button"
									onClick={() =>
										change({ custom: c.custom.filter((x) => x.id !== card.id) })
									}
								>
									นำใบที่ {i + 1} ออก
								</button>
							</div>
						))}
						<button
							type="button"
							disabled={c.custom.length >= 60}
							onClick={() =>
								change({
									custom: [
										...c.custom,
										{ id: "c" + crypto.randomUUID(), name: "", meaning: "" },
									],
								})
							}
						>
							เพิ่มไพ่ทีละใบ
						</button>
						{deckInvalid && <p>กรอกข้อมูลให้ครบอย่างน้อย 5 ใบก่อนบันทึก</p>}
						<details>
							<summary>นำเข้าหลายใบด้วย JSON</summary>
							<label>
								JSON รายการไพ่ 5 ถึง 60 ใบ มี id, name, meaning
								<textarea value={json} onChange={(e) => edit(e.target.value)} />
							</label>
							<button
								type="button"
								onClick={() => {
									try {
										change({ custom: custom.parse(JSON.parse(json)) });
										tell("ตรวจตัวอย่างด้านล่างก่อนบันทึก");
									} catch {
										tell("ตรวจรูปแบบและรหัสไพ่ซ้ำ");
									}
								}}
							>
								ตรวจสำรับและนำเข้าร่าง
							</button>
						</details>
						<button type="button" onClick={() => change({ custom: [] })}>
							นำสำรับออก
						</button>
						<details>
							<summary>เฉดสีประจำวัน</summary>
							<p>ปรับเฉดให้ยังตรงกับชื่อสีตามวัน</p>
							<div className="fields">
								{c.swatches.map((v, i) => (
									<label key={String(i)}>
										{
											[
												"อาทิตย์ แดง",
												"จันทร์ เหลือง",
												"อังคาร ชมพู",
												"พุธ เขียว",
												"พฤหัสบดี ส้ม",
												"ศุกร์ ฟ้า",
												"เสาร์ ม่วง",
											][i]
										}
										<input
											type="color"
											value={v}
											onChange={(e) =>
												change({
													swatches: c.swatches.map((x, j) =>
														j === i ? e.target.value : x,
													),
												})
											}
										/>
									</label>
								))}
							</div>
						</details>
						<label>
							เลขเล่นสนุก ปรับหลักหน่วย 0 ถึง 9
							<input
								type="number"
								value={c.digitOffset}
								onChange={(e) => change({ digitOffset: +e.target.value })}
							/>
						</label>
					</>
				)}
				{tab === 4 && (
					<>
						<Workshop enabled={s.typhoonLab} csrf={s.csrf} rules={c.rules} />
						<h3>เปรียบเทียบวิธีเลือกมุมอ่าน</h3>
						<p>
							ใช้โจทย์งานชุดเดียวกัน เลือก 2 ถึง 4 โมเดล
							จำนวนโทเคนและค่าใช้จ่ายที่ไม่ได้รับจากผู้ให้บริการถือว่าไม่ทราบ
						</p>
						{s.active.routes
							.filter((r) => r.enabled)
							.flatMap((r) =>
								providers[r.id].map((m) => {
									const id = r.id + "|" + m;
									return (
										<label key={id}>
											<input
												type="checkbox"
												checked={models.includes(id)}
												onChange={(e) =>
													check(
														e.target.checked
															? [...models, id]
															: models.filter((x) => x !== id),
													)
												}
											/>
											{m}
										</label>
									);
								}),
							)}
						<button
							type="button"
							disabled={models.length < 2 || models.length > 4}
							onClick={() => lab(models)}
						>
							เปรียบเทียบ
						</button>
						{job && (
							<div className="actions">
								คะแนนภาษาไทย{" "}
								{[1, 2, 3, 4, 5].map((rating) => (
									<button
										type="button"
										key={rating}
										onClick={() =>
											act(async () => {
												await post("rate", { id: job, rating });
												tell("บันทึกแล้ว");
											})
										}
									>
										{rating}
									</button>
								))}
							</div>
						)}
					</>
				)}
				{tab === 5 && (
					<>
						<label>
							สิทธิ์ทั่วไปวันถัดไป (1 ถึง 5)
							<input
								type="number"
								value={c.limits.general}
								onChange={(e) =>
									change({ limits: { ...c.limits, general: +e.target.value } })
								}
							/>
						</label>
						<label>
							หมายเหตุเพิ่มเติม
							<input
								value={c.notice}
								onChange={(e) => change({ notice: e.target.value })}
							/>
						</label>
						<label>
							คำที่ให้หยุดเพิ่ม คั่นด้วยจุลภาค
							<input
								value={c.blocked.join(",")}
								onChange={(e) =>
									change({
										blocked: e.target.value ? e.target.value.split(",") : [],
									})
								}
							/>
						</label>
						<p>งบคำขอ AI วันนี้เหลือ {30 - s.spent} จาก 30 ครั้ง ตามเวลา UTC</p>
						{s.metrics.map((x) => (
							<p key={x.day}>
								{x.day} อ่าน {x.total} สำรอง {x.fallback} มีประโยชน์ {x.helpful}{" "}
								ไม่ตรงประเด็น {x.other}
							</p>
						))}
						{s.logs.map((x) => (
							<details key={x.id}>
								<summary>
									รุ่น {x.revision} คำขอ {x.id.slice(0, 8)}
								</summary>
								<pre>{x.trace}</pre>
							</details>
						))}
					</>
				)}
				{tab > 0 && (
					<section id="release-actions">
						<h2>ก่อนเผยแพร่</h2>
						{tooLarge && (
							<p role="alert">
								ร่างนี้ใหญ่เกินกว่าที่ระบบจะบันทึกได้ กรุณาลดข้อความหรือจำนวนรายการก่อนบันทึก
							</p>
						)}
						{incomplete && (
							<p role="alert">
								กรอกชื่อและบทอ่านของ “{incomplete.title}”
								พร้อมผู้เขียนและตำแหน่งที่มาอย่างน้อย 8 ตัวอักษรในคลังความรู้
							</p>
						)}
						{deckInvalid && <p>ตรวจสำรับในคลังความรู้ให้ครบอย่างน้อย 5 ใบ</p>}
						<p>
							{dirty
								? "บันทึกสิ่งที่แก้ไขก่อน ระบบจึงจะทดสอบฉบับนี้ได้"
								: tested
									? "ทดสอบผ่านแล้วในขอบเขตนี้ ยืนยันรหัสผ่านเพื่อเผยแพร่ภายในวันนี้ตามเวลาไทย"
									: s.testedScope
										? "ขอบเขตนี้ต่างจากที่ทดสอบไว้ กดทดสอบร่างอีกครั้งก่อนเผยแพร่"
										: needsRights
											? "ตรวจที่มาและรับรองร่างที่บันทึกไว้ด้านล่าง แล้วกดทดสอบร่าง"
											: "ทดสอบร่างให้ผ่านก่อน จึงจะกดเผยแพร่ได้"}
						</p>
						<div className="actions">
							<button
								type="button"
								className="primary"
								disabled={unsavable}
								onClick={() => action("save")}
							>
								บันทึกร่าง
							</button>
							<button
								type="button"
								disabled={dirty}
								onClick={() => action("test")}
							>
								ทดสอบร่าง
							</button>
						</div>
						<p role="status">{msg}</p>
						{test && (
							<details>
								<summary>ดูผลการทำงานของแต่ละขั้น</summary>
								<pre>{test}</pre>
							</details>
						)}
						<label>
							ขอบเขตการเผยแพร่และย้อนกลับ
							<select
								value={scope}
								onChange={(e) => {
									publishScope(e.target.value);
									report("");
									tell("");
								}}
							>
								{options({ all: "ทุกขั้นตอนและการตั้งค่า", ...names })}
							</select>
						</label>
						<p>ถ้าแก้ผู้ให้บริการ คลังความรู้ หรือสิทธิ์ ให้เลือกทุกขั้นตอนและการตั้งค่า</p>
						<p>
							การทดสอบครอบคลุมห้าหัวข้อในสามวิธีอ่านแบบไม่ใช้โมเดล
							และทดลองแต่ละวิธีด้วยเรื่องงานตามการตั้งค่าจริง ถ้าเปิดใช้โมเดล
							การทดลองส่วนนี้อาจใช้โควตาของผู้ให้บริการ ผู้ดูแลยังต้องตรวจเนื้อหาก่อนเผยแพร่
						</p>
						<label>
							ฉบับก่อนหน้า
							<select value={target} onChange={(e) => select(+e.target.value)}>
								{s.history.map((r) => (
									<option key={r.id} value={r.id}>
										{r.id} {r.author}{" "}
										{r.created ? new Date(r.created).toLocaleString("th") : ""}
									</option>
								))}
							</select>
						</label>
						<button
							type="button"
							onClick={() =>
								act(async () => {
									set(await api<Config>("admin/version/" + target));
									tell("คัดลอกเป็นร่างในเครื่องแล้ว");
								})
							}
						>
							คัดลอกฉบับนี้
						</button>
						<details>
							<summary>เทียบร่างกับฉบับใช้งาน</summary>
							{differs.map((k) => (
								<pre key={k}>
									{k} {JSON.stringify(s.active[k])} → {JSON.stringify(c[k])}
								</pre>
							))}
						</details>
						{target !== s.id && (
							<p>
								หากย้อนกลับ จะนำข้อมูลฉบับ {target} มาแทนฉบับ {s.id} เฉพาะส่วน
								{scope === "all"
									? "ทุกขั้นตอนและการตั้งค่า"
									: names[scope as keyof typeof names]}{" "}
								แล้วบันทึกเป็นฉบับใหม่
							</p>
						)}
						<form
							onSubmit={(e) => {
								e.preventDefault();
								const pwd = String(new FormData(e.currentTarget).get("password"));
								e.currentTarget.reset();
								action(
									(e.nativeEvent as SubmitEvent).submitter?.id === "approve"
										? "approve"
										: (e.nativeEvent as SubmitEvent).submitter?.id === "rollback"
											? "rollback"
											: "publish",
									pwd,
								);
							}}
						>
							<label>
								ยืนยันรหัสผ่านก่อนเปลี่ยนฉบับใช้งาน
								<input
									type="password"
									name="password"
									required
									autoComplete="current-password"
								/>
							</label>
							<div className="actions">
								{needsRights && (
									<div>
										<p>{ownerStatement}</p>
										<button type="submit" id="approve" disabled={dirty}>
											รับรองที่มาของร่างที่บันทึก
										</button>
									</div>
								)}
								<button
									type="submit"
									className="primary"
									disabled={dirty || !tested}
								>
									เผยแพร่
								</button>
								<button
									type="submit"
									id="rollback"
									disabled={dirty || target === s.id}
								>
									ย้อนกลับฉบับที่เลือก
								</button>
							</div>
						</form>
					</section>
				)}
			</fieldset>
		</div>
	);
}
