import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";

import { parseDockerVersionResponse } from "../src/parse-version.js";

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

it("parseDockerVersionResponse reads verified engine fields from fixture", () => {
	const body = readFileSync(join(fixturesDir, "version.json"), "utf8");
	const { engine, errors } = parseDockerVersionResponse(
		"docker",
		"/var/run/docker.sock",
		200,
		body,
	);
	assert.equal(errors.length, 0);
	assert.ok(engine);
	assert.equal(engine?.version.engineVersion.value, "27.4.0");
	assert.equal(engine?.version.apiVersion.value, "1.47");
});

it("parseDockerVersionResponse surfaces HTTP failures", () => {
	const { engine, errors } = parseDockerVersionResponse(
		"docker",
		"/var/run/docker.sock",
		400,
		"bad request",
	);
	assert.equal(engine, null);
	assert.equal(errors[0]?.code, "api_incompatible");
});
