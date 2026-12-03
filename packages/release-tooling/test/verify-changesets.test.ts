import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as it } from "node:test";

import {
	validateChangesetFile,
	verifyChangesetsOnDisk,
} from "../src/verify-changesets.js";

it("validateChangesetFile accepts well-formed changeset", () => {
	const dir = mkdtempSync(join(tmpdir(), "tv-changeset-"));
	const file = join(dir, "happy.md");
	writeFileSync(
		file,
		`---
"tideview": patch
---

Fix terminal layout after exit.
`,
	);
	const issues = validateChangesetFile(file, new Set(["tideview"]));
	assert.equal(issues.length, 0);
	rmSync(dir, { recursive: true, force: true });
});

it("validateChangesetFile rejects unknown package", () => {
	const dir = mkdtempSync(join(tmpdir(), "tv-changeset-"));
	const file = join(dir, "bad.md");
	writeFileSync(
		file,
		`---
"@tideview/unknown": minor
---

Oops.
`,
	);
	const issues = validateChangesetFile(file, new Set(["tideview"]));
	assert.ok(issues.some((i) => i.message.includes("Unknown package")));
	rmSync(dir, { recursive: true, force: true });
});

it("verifyChangesetsOnDisk requires config", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-changeset-"));
	const errors = verifyChangesetsOnDisk(root, new Set(["tideview"]));
	assert.ok(errors.some((e) => e.includes("config.json")));
	mkdirSync(join(root, ".changeset"), { recursive: true });
	writeFileSync(
		join(root, ".changeset", "config.json"),
		JSON.stringify({ changelog: false, commit: false }),
	);
	const ok = verifyChangesetsOnDisk(root, new Set(["tideview"]));
	assert.equal(ok.length, 0);
	rmSync(root, { recursive: true, force: true });
});
