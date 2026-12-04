import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";

import { parsePodmanVersionResponse } from "../src/parse-version.js";

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

it("parsePodmanVersionResponse reads verified engine fields from fixture", () => {
	const body = readFileSync(join(fixturesDir, "libpod-version.json"), "utf8");
	const { engine, errors } = parsePodmanVersionResponse(
		"podman",
		"/run/podman/podman.sock",
		200,
		body,
	);
	assert.equal(errors.length, 0);
	assert.ok(engine);
	assert.equal(engine?.version.engineVersion.value, "5.2.5");
	assert.equal(engine?.version.apiVersion.value, "5.2.0");
});

it("parsePodmanVersionResponse surfaces parse failures", () => {
	const { engine, errors } = parsePodmanVersionResponse(
		"podman",
		"/run/podman/podman.sock",
		200,
		"not-json",
	);
	assert.equal(engine, null);
	assert.equal(errors[0]?.code, "parse_error");
});
