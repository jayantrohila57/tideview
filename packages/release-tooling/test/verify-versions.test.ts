import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as it } from "node:test";

import { verifyVersions } from "../src/verify-versions.js";

function writePackage(dir: string, pkg: Record<string, unknown>): void {
	mkdirSync(dir, { recursive: true });
	writeFileSync(join(dir, "package.json"), JSON.stringify(pkg, null, "\t"));
}

it("verifyVersions rejects private publishable tideview", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-ver-"));
	writePackage(root, {
		name: "@tideview/monorepo",
		private: true,
		version: "0.0.0",
	});
	writePackage(join(root, "apps", "tui"), {
		name: "tideview",
		version: "0.0.1",
		private: true,
		publishConfig: { access: "public" },
	});
	const errors = verifyVersions(root);
	assert.ok(errors.some((e) => e.includes("cannot be private")));
	rmSync(root, { recursive: true, force: true });
});

it("verifyVersions accepts tideview at 0.0.1 public", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-ver-"));
	writePackage(root, {
		name: "@tideview/monorepo",
		private: true,
		version: "0.0.0",
	});
	writePackage(join(root, "apps", "tui"), {
		name: "tideview",
		version: "0.0.1",
		publishConfig: { access: "public" },
		bin: { tideview: "./dist/main.js" },
		license: "MIT",
		engines: { node: ">=20.11.0" },
	});
	const errors = verifyVersions(root).filter(
		(e) => !(e.includes("Build output") || e.includes("Unauthorized staged")),
	);
	assert.equal(errors.length, 0);
	assert.ok(existsSync(join(root, "apps", "tui", "package.json")));
	rmSync(root, { recursive: true, force: true });
});
