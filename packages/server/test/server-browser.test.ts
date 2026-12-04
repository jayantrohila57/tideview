import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const survivalRunner = join(
	packageRoot,
	"test",
	"helpers",
	"browser-error-survival-runner.ts",
);

it("startTideviewServer keeps running after browser launch failure", () => {
	const result = spawnSync(
		process.execPath,
		["--import", "tsx", survivalRunner],
		{
			cwd: packageRoot,
			encoding: "utf8",
			timeout: 5000,
		},
	);
	assert.equal(
		result.status,
		0,
		`server exited early:\n${result.stderr}\n${result.stdout}`,
	);
	assert.match(
		result.stderr,
		/Could not open a browser automatically/u,
		"expected manual URL fallback on stderr",
	);
});
