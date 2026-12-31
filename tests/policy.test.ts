import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { dayKey, sessionSQL, purge } from "../src/policy";
import { normalize, thai } from "../src/engines";
import { sources, rules } from "../src/catalog";
it("Bangkok midnight by server epoch", () => {
	expect(dayKey(Date.parse("2026-12-31T16:59:59.999Z"))).toBe("2026-12-31");
	expect(dayKey(Date.parse("2026-12-31T17:00Z"))).toBe("2027-01-01");
});
it("session expiry, revocation and bounded retention", () => {
	const db = new DatabaseSync(":memory:");
	for (const name of ["0001_init", "0002_rights"])
		db.exec(readFileSync("migrations/" + name + ".sql", "utf8"));
	db.exec(
		"INSERT INTO admin_users VALUES('example','fixture','fixture',1);INSERT INTO admin_sessions VALUES('sid','example',100,'x'); INSERT INTO limits VALUES('old',1,100),('keep',1,200); INSERT INTO requests VALUES('a','g','2026-12-30','general','x',0,'[]',0,100,'[]',0,NULL)",
	);
	expect(db.prepare(sessionSQL).get("sid", 99)).toBeTruthy();
	expect(db.prepare(sessionSQL).get("sid", 100)).toBeUndefined();
	db.exec("UPDATE admin_users SET enabled=0");
	expect(db.prepare(sessionSQL).get("sid", 99)).toBeUndefined();
	for (const sql of purge) expect(db.prepare(sql).run(101).changes).toBe(1);
	expect(db.prepare("SELECT k FROM limits").get()?.k).toBe("keep");
	db.close();
});
it("unknown time omits precision across Thai solar ingress", () => {
	const b = normalize(
		{
			date: "1990-05-15",
			era: "CE",
			time: "",
			zone: "Asia/Bangkok",
			certainty: "unknown",
			province: "",
			dawn: false,
			yun: "",
		},
		"2026-12-31",
	);
	const h = thai(b);
	expect(h.points.every((x) => x.angle === "" && !x.house && !x.standard)).toBe(
		true,
	);
	expect(h.points.some((x) => x.name === "อาทิตย์")).toBe(false);
});
it("every enabled rule family resolves a registered source", () => {
	for (const [key, ids] of Object.entries(rules)) {
		expect(Object.hasOwn(sources, key)).toBe(true);
		expect(ids.length).toBeGreaterThan(0);
	}
	expect(Object.keys(rules).sort()).toEqual(Object.keys(sources).sort());
});
