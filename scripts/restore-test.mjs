// Disposable synthetic databases only. No production or staging exports.
import { DatabaseSync } from "node:sqlite";
import {
	readFileSync,
	readdirSync,
	mkdtempSync,
	rmSync,
	rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { purge, sessionSQL } from "../src/policy.ts";
const root = mkdtempSync(join(tmpdir(), "dooduang-restore-"));
const open = (name) => new DatabaseSync(join(root, name));
const source = open("origin.sqlite");
try {
	for (const f of readdirSync("migrations")
		.filter((x) => x.endsWith(".sql"))
		.sort())
		source.exec(readFileSync(join("migrations", f), "utf8"));
	source.exec(`INSERT INTO admin_users VALUES('fixture@example.test','dummy','discarded',1);
 INSERT INTO admin_sessions VALUES('demo','fixture@example.test',101,'demo');
 INSERT INTO limits VALUES('demo',1,101);
 INSERT INTO requests VALUES('id','demo','2027-01-01','general','digest',0,'[]',99,101,'[]',0,NULL);
 INSERT INTO revisions(body,author,created) VALUES('{"fixture":true}','fixture',100);
 UPDATE state SET active=1,generation=2;
 INSERT INTO audit(action,author,revision,created) VALUES('publish','fixture',1,100);`);
	source.prepare("VACUUM INTO ?").run(join(root, "snapshot.sqlite"));
	source.exec("UPDATE state SET active=0");
	const restored = open("snapshot.sqlite");
	try {
		assert.equal(
			restored.prepare("PRAGMA integrity_check").get().integrity_check,
			"ok",
		);
		assert.deepEqual(restored.prepare("PRAGMA foreign_key_check").all(), []);
		assert.equal(
			restored
				.prepare(
					"SELECT body FROM revisions JOIN state ON revisions.id=state.active",
				)
				.get().body,
			'{"fixture":true}',
		);
		assert.equal(
			restored.prepare(sessionSQL).get("demo", 100).email,
			"fixture@example.test",
		);
		assert.equal(restored.prepare(sessionSQL).get("demo", 101), undefined);
		for (const sql of purge) {
			const stmt = restored.prepare(sql);
			assert.equal(stmt.run(100).changes, 0);
			assert.equal(stmt.run(102).changes, 1);
			assert.equal(stmt.run(103).changes, 0);
		}
		assert.equal(restored.prepare("SELECT count(*) n FROM audit").get().n, 1);
		console.log(
			"PASS isolated SQLite snapshot, restored revision, foreign keys, expiry, idempotent cleanup and retained audit",
		);
	} finally {
		restored.close();
	}
} finally {
	source.close();
	for (const f of ["origin.sqlite", "snapshot.sqlite"])
		rmSync(join(root, f), { force: true });
	rmdirSync(root);
}
