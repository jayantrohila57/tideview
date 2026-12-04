import assert from "node:assert/strict";
import { test as it } from "node:test";

import { computeStagedFingerprint } from "../src/release-impact-fingerprint.js";

it("computeStagedFingerprint is order-independent", () => {
	const a = computeStagedFingerprint(["b", "a", "c"]);
	const b = computeStagedFingerprint(["a", "b", "c"]);
	assert.equal(a, b);
	assert.equal(a.length, 64);
});
