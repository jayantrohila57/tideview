import assert from "node:assert/strict";
import { test as it } from "node:test";

import { CHANNEL_DIST_TAGS } from "../src/constants.js";
import { isPrereleaseVersion } from "../src/verify-changesets.js";

it("stable channel must not target canary dist-tag", () => {
	assert.equal(CHANNEL_DIST_TAGS.stable, "latest");
	assert.equal(CHANNEL_DIST_TAGS.canary, "canary");
	assert.notEqual(CHANNEL_DIST_TAGS.stable, CHANNEL_DIST_TAGS.canary);
});

it("detects prerelease versions", () => {
	assert.ok(isPrereleaseVersion("0.0.2-canary.20261203.abc"));
	assert.ok(!isPrereleaseVersion("0.0.1"));
});
