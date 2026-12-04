import assert from "node:assert/strict";
import { it } from "node:test";

import { unavailableFact, verifiedFact } from "../src/facts.js";

it("verifiedFact marks kind verified", () => {
	const fact = verifiedFact("27.4.0");
	assert.equal(fact.kind, "verified");
	assert.equal(fact.value, "27.4.0");
});

it("unavailableFact carries reason", () => {
	const fact = unavailableFact<string>("engine not running");
	assert.equal(fact.kind, "unavailable");
	assert.equal(fact.value, null);
	assert.equal(fact.reason, "engine not running");
});
