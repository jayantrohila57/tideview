import assert from "node:assert/strict";
import { test as it } from "node:test";

import { verifyStagedCommitIntegrity } from "../src/validate-commit.js";

it("verifyStagedCommitIntegrity reports no overlap when nothing staged", () => {
	const errors = verifyStagedCommitIntegrity();
	assert.equal(errors.length, 0);
});
