import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

import { parseCliArgs } from "../src/cli.js";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(packageRoot, "dist", "main.js");

const VERSION_PATTERN = /Tideview 0\.0\.1/u;
const TAGLINE_PATTERN = /See what you're running/u;

it("parseCliArgs routes default, tui, web, help, and version", () => {
	assert.deepEqual(parseCliArgs([]), { kind: "tui" });
	assert.deepEqual(parseCliArgs(["tui"]), { kind: "tui" });
	assert.deepEqual(parseCliArgs(["--help"]), { kind: "help" });
	assert.deepEqual(parseCliArgs(["--version"]), { kind: "version" });
	assert.deepEqual(parseCliArgs(["web", "--port", "8080", "--no-open"]), {
		kind: "web",
		options: { port: 8080, openBrowser: false },
	});
});

function runBin(args: string[]) {
	return spawnSync(process.execPath, [bin, ...args], {
		encoding: "utf8",
	});
}

it("tideview --version exits 0", () => {
	const result = runBin(["--version"]);
	assert.equal(result.status, 0);
	assert.match(result.stdout, VERSION_PATTERN);
});

it("tideview --help documents web and tui", () => {
	const result = runBin(["--help"]);
	assert.equal(result.status, 0);
	assert.match(result.stdout, TAGLINE_PATTERN);
	assert.match(result.stdout, /tideview web/u);
});
