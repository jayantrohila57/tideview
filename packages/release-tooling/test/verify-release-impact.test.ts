import assert from "node:assert/strict";
import { join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

import { computeStagedFingerprint } from "../src/release-impact-fingerprint.js";
import { pathRequiresReleaseImpactAtRoot } from "../src/verify-release-impact.js";

const root = join(fileURLToPath(new URL("../../..", import.meta.url)));

it("brand workspace dependency changes require release impact", () => {
	assert.ok(
		pathRequiresReleaseImpactAtRoot(root, "packages/brand/src/index.ts"),
	);
});

it("docs paths do not require release impact", () => {
	assert.ok(
		!pathRequiresReleaseImpactAtRoot(root, "docs/standards/VERSIONING.md"),
	);
});

it("no-release fingerprint changes when staged paths change", () => {
	const first = computeStagedFingerprint(["package.json"]);
	const second = computeStagedFingerprint(["package.json", "pnpm-lock.yaml"]);
	assert.notEqual(first, second);
});
