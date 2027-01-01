import { it, expect, vi, afterEach } from "vitest";
import {
	contentEdition,
	sourceEdition,
	evidence,
	guard,
	topics,
} from "../src/catalog";
import { km } from "../src/config";
import {
	intent,
	focus,
	angles,
	situations,
	retrieve,
	type Topic,
} from "../src/reflections";
import { parseDraft } from "../src/composer";
import { workshop, synthetic, labRequest, intact } from "../src/workshop";
import { status, type Env } from "../src/pipeline";
import { thaiFocus } from "../src/thaiFocus";
import { thai, life, normalize } from "../src/engines";

const sample = synthetic("work", 0, 0);
const correct = {
	id: "demo",
	ids: sample.notes.map((x) => x.id),
	text:
		sample.notes[0].text +
		" ควรแยกหน้าที่ที่อยากทำต่อกับหน้าที่ที่อยากเปลี่ยน แล้วดูว่างานใหม่ต่างจากงานเดิมตรงไหน",
};
const check = (x: unknown) =>
	parseDraft(JSON.stringify([x]), [sample], guard)[0];
const fixture = { topic: "work", variant: 0, index: 0, tone: "warm" } as const;
const env = {
	TYPHOON_API_KEY: "fake-test-token",
	TYPHOON_LAB: "synthetic-v1",
	DB: { prepare: () => ({ bind: () => ({ first: async () => ({ n: 1 }) }) }) },
} as unknown as Env;
afterEach(() => vi.unstubAllGlobals());
it("requires exact evidence order, shape and safe draft text", () => {
	expect(check(correct)).toEqual(correct);
	for (const invalid of [
		{ ...correct, ids: [] },
		{ ...correct, ids: [...correct.ids].reverse() },
		{ ...correct, id: "another" },
		{ ...correct, prompt: 1 },
		null,
		...[
			"คุณควร",
			"เจ้าชะตาควร",
			"ไพ่ใบนี้หมายถึง",
			"จงโอบรับ",
			"ทำการ",
			"ผู้ถามควร",
			"ลอง",
			"ทำใจให้สบาย",
			"ดาวเสาร์อยู่เรือน",
			"หวย",
			"เลขเด็ด",
			"https://",
			"แน่นอน",
			"99",
			"รหัสผ่าน",
		].map((s) => ({ ...correct, text: s + correct.text })),
	])
		expect(check(invalid)).toBeFalsy();
	expect(parseDraft("oops", [sample], guard)).toEqual([]);
});
it("synthetic lab cannot receive raw questions or chart data", async () => {
	for (const extra of [
		{ facts: { thai: 1 } },
		{ question: "sensitive" },
		{ topic: "other" },
		{ tone: "injection" },
		{ variant: 12 },
		{ topic: "today", index: 4 },
	])
		expect(labRequest.safeParse({ ...fixture, ...extra }).success).toBe(false);
	expect(status(env, "typhoon").allowed).toBe(false);
	const fn = vi.fn().mockResolvedValue(
		Response.json({
			choices: [{ message: { content: JSON.stringify([correct]) } }],
		}),
	);
	vi.stubGlobal("fetch", fn);
	expect(
		(await workshop({ ...env, TYPHOON_LAB: undefined }, fixture)).status,
	).toBe("disabled");
	expect(fn).not.toHaveBeenCalled();
	const r = await workshop(env, fixture);
	expect(r.status).toBe("draft");
	expect(JSON.stringify(r)).not.toContain("fake-test");
	expect(fn.mock.calls[0][0]).toBe(
		"https://api.opentyphoon.ai/v1/chat/completions",
	);
	expect(fn.mock.calls[0][1].body).not.toContain("fake-test");
	expect(JSON.parse(fn.mock.calls[0][1].body).messages[0]).toMatchObject({
		role: "system",
		content: expect.stringContaining("พี่หมอใจดี"),
	});
	expect(fn.mock.calls[0][1].redirect).toBe("manual");
});
it("blocks missing anchors and an invented rewriting step across a locked premise", () => {
	const first = sample.notes[0].text;
	expect(intact(correct.text, first, "work", 0)).toBe(true);
	expect(
		intact(correct.text.replace("งานใหม่", "งานอื่น"), first, "work", 0),
	).toBe(false);
	expect(intact(correct.text + " อาจต้องเรียบเรียงใหม่", first, "work", 0)).toBe(
		false,
	);
});
it("withholds a draft that rewrites the locked premise", async () => {
	vi.stubGlobal(
		"fetch",
		vi.fn().mockResolvedValue(
			Response.json({
				choices: [
					{
						message: {
							content: JSON.stringify([
								{
									...correct,
									text: "เนื้อหานี้เปลี่ยนจากต้นฉบับทั้งที่ใช้รหัสประเด็นเดิมครบถ้วน",
								},
							]),
						},
					},
				],
			}),
		),
	);
	expect((await workshop(env, fixture)).status).toBe("rejected");
});
it("never follows upstream redirects with the authorization header", async () => {
	const fn = vi.fn().mockResolvedValue(
		new Response(null, {
			status: 307,
			headers: { Location: "https://example.invalid" },
		}),
	);
	vi.stubGlobal("fetch", fn);
	expect(await workshop(env, fixture)).toMatchObject({
		status: "unavailable",
		http: 307,
	});
	expect(fn).toHaveBeenCalledTimes(1);
});
it("lab fails closed on malformed, exhausted and rate limited replies", async () => {
	vi.stubGlobal(
		"fetch",
		vi
			.fn()
			.mockResolvedValueOnce(new Response("", { status: 429 }))
			.mockResolvedValueOnce(
				Response.json({ choices: [{ message: { content: "bad" } }] }),
			),
	);
	expect((await workshop(env, fixture)).status).toBe("limit");
	expect((await workshop(env, fixture)).status).toBe("rejected");
	const noBudget = {
		...env,
		DB: { prepare: () => ({ bind: () => ({ first: async () => null }) }) },
	} as unknown as Env;
	expect((await workshop(noBudget, fixture)).status).toBe("budget");
});
it("topic and situation match locally without echoing a name", () => {
	const note = "อยากเปลี่ยนงาน ชื่อทดสอบส่วนบุคคล";
	const i = intent("work", note);
	expect(i).toBe(0);
	expect(JSON.stringify(retrieve("work", i, { thai: 0 }))).not.toContain(
		"ทดสอบส่วนบุคคล",
	);
	for (const key of Object.keys(topics) as Topic[]) {
		expect(focus(key, -1)[0]).toBe("ภาพรวม");
		for (const [j, [, terms]] of situations[key].entries())
			expect(intent(key, terms.split("|")[0])).toBe(j);
	}
	for (const values of Object.values(angles))
		expect(new Set(values).size).toBe(values.length);
	expect(
		retrieve("work", 1, { thai: 0, bazi: 0, life: 1, western: 11 }).notes.map(
			(x) => x.id,
		),
	).toEqual(["thai.0", "western.11", "life.1", "bazi.0"]);
});
it("no-code rule condition respects the engine scale including zero", () => {
	const row = {
		id: "a",
		topic: "all",
		title: "ตัวอย่าง",
		text: "ลองถามตัวเอง",
		section: "บทความเขียนเอง",
		source: "DD-ORIGINAL",
		rights: "original",
		verified: true,
	};
	for (const [system, value, ok] of [
		["thai", 0, true],
		["life", 0, false],
		["life", 12, true],
		["western", 12, false],
		["bazi", 10, false],
		["cards", 2, false],
		["glossary", 2, false],
	]) {
		expect(km.safeParse({ ...row, system, value }).success).toBe(ok);
	}
});
it("uses actual effort star and specific slots in bases eight and nine", () => {
	const b = normalize(
		{
			date: "1990-05-15",
			era: "CE",
			time: "10:30",
			certainty: "exact",
			zone: "Asia/Bangkok",
			province: "TH-50",
			dawn: false,
			yun: "",
		},
		"2027-01-01",
	);
	const th = thai(b),
		g = life(b);
	const result = thaiFocus(th, g, "work");
	expect(result[0].fact).toContain("ศุกร์ (6)");
	expect(result[1].fact).toContain("อาทิตย์ (1)");
	expect(result[2].fact).toContain("ทาสา ได้ " + g.rows[7][1]);
	expect(result[2].fact).toContain("สักกะ ได้ " + g.rows[8][1]);
	expect(thaiFocus({ ...th, taksa: [] }, null, "love")).toEqual([]);
});
expect(
	check({ ...correct, text: "ดวงชะตาจะนำมาซึ่งโอกาสในการเริ่มต้นใหม่" }),
).toBeFalsy();
it("keeps content edition independent of workflow changes and scopes custom cards", () => {
	for (const revision of [3, 9]) {
		for (const key of ["original", "tarot"] as const)
			expect(evidence(key, revision, "tarot")).toMatchObject({
				content_version: contentEdition,
				configuration_revision: revision,
			});
		expect(evidence("original", revision, "custom").content_version).toBe(
			contentEdition,
		);
	}
	expect(sourceEdition("custom", 3)).not.toBe(sourceEdition("custom", 9));
});
import { editorial, editorialNotes, readings } from "../src/editorial";
it("binds all situation pairs to the selected topic, never a filler card", () => {
	const articles = new Set<string>();
	for (const topic of Object.keys(situations) as Topic[]) {
		expect(readings[topic]).toHaveLength(situations[topic].length + 1);
		for (let index = -1; index < situations[topic].length; index++) {
			const row = editorial(topic, index);
			articles.add(row.text);
			expect(row.id).toBe(retrieve(topic, index, {}).id);
			expect(guard(row.text)).toBeFalsy();
			expect(row.text).not.toMatch(/[—–·•]|คุณ(?!ค่า|ภาพ|สมบัติ)/);
			if (index >= 0)
				for (let v = 0; v < 12; v++) {
					const notes = editorialNotes(topic, index);
					expect(notes.every((n) => n.id.startsWith(row.id + "."))).toBe(true);
					expect(notes).toEqual(synthetic(topic, index, v).notes);
					expect(notes.map((n) => n.text).join(" ")).toBe(row.text);
				}
		}
	}
	expect(articles.size).toBe(23);
	expect(editorial("money", 0).text).not.toContain("ต้นแบบ");
	expect(editorial("work", -1).text).not.toContain("เปลี่ยนงาน");
});
it("uses forty distinct original Thai lenses only when the matching star exists", () => {
	const labels = ["อุตสาหะ", "บริวาร", "มูละ", "เดช", "ศรี", "มนตรี"];
	const seen = new Set<string>();
	for (let n = 1; n <= 8; n++) {
		const th = { taksa: labels.map((x) => x + " " + n) } as ReturnType<
			typeof thai
		>;
		for (const topic of Object.keys(situations) as Topic[]) {
			const note = thaiFocus(th, null, topic)[0];
			expect(note.id).toMatch(new RegExp("\\." + n + "\\." + topic + "$"));
			expect(note.rule).toBe("taksa.0600");
			seen.add(note.text);
		}
	}
	expect(seen.size).toBe(40);
	expect(thaiFocus(null, null, "work")).toEqual([]);
});
import { compute, resultEnvelope } from "../src/reading";
it.each(["exact", "unknown", "approx"] as const)(
	"exports only supported birth ruler evidence for %s time",
	(certainty) => {
		const day = "2027-01-01";
		const c = compute(
			{
				date: "2024-01-04",
				time: "05:59",
				certainty,
				era: "CE",
				zone: "Asia/Bangkok",
				province: "",
				dawn: false,
				yun: "",
			},
			day,
			"life",
			false,
		);
		type Args = Parameters<typeof resultEnvelope>;
		const [group] = JSON.parse(
			resultEnvelope(
				c,
				{ version: 1, offset: 0, swatches: [] } as unknown as Args[1],
				{ day, deck: "" } as Args[2],
			),
		);
		expect(group.system_id).toBe("life");
		expect(group.assumptions.day_boundary).toBe("00:00");
		const ids = group.evidence.map((e: { source_id: string }) => e.source_id);
		for (const id of ["TH-MAHA-DAY", "TH-108", "TH-SUB"])
			expect(ids.includes(id)).toBe(certainty === "exact");
		if (certainty === "exact") {
			expect(group.assumptions.maha_taksa_boundary).toBe("06:00");
			expect(c.gr?.cycle[0].star).toBe("ราหู");
		} else {
			expect(group.assumptions.maha_taksa_boundary).toBeUndefined();
			expect(group.unavailable).toContain("maha_taksa_cycle");
		}
	},
);
it("separates original context from administrator cards in the exported envelope", () => {
	type Args = Parameters<typeof resultEnvelope>;
	for (const version of [3, 9]) {
		const snapshot = JSON.parse(
			resultEnvelope(
				{ weekday: null, digit: 2 } as Args[0],
				{
					version,
					offset: 1,
					cards: [{ id: "example", name: "example", meaning: "ข้อความทดสอบ" }],
					credit: "editor",
				} as Args[1],
				{ day: "2027-01-01", deck: "custom" } as Args[2],
			),
		);
		expect(snapshot[0]).toMatchObject({
			system_id: "custom",
			content_version: "admin-" + version,
			configuration_revision: version,
			evidence: [
				{ source_id: "DD-ORIGINAL", content_version: contentEdition },
				{
					source_id: "DD-ADMIN",
					creator: "editor",
					card_ids: ["example"],
					content_version: "admin-" + version,
				},
			],
		});
		expect(snapshot[1].content_version).toBe(contentEdition);
	}
});
