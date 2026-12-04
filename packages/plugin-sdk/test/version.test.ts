import assert from "node:assert/strict";
import { it } from "node:test";

import { PLUGIN_SDK_VERSION } from "../src/version.js";

it("PLUGIN_SDK_VERSION is set for Phase 01", () => {
	assert.equal(PLUGIN_SDK_VERSION, "1.0.0");
});
