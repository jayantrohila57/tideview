import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { handleCliArgs, shouldRunTui } from "../src/cli.ts";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(packageRoot, "bin", "tideview.mjs");

test("handleCliArgs resolves help, version, and tui modes", () => {
	assert.equal(handleCliArgs(["--help"]), "help");
	assert.equal(handleCliArgs(["-h"]), "help");
	assert.equal(handleCliArgs(["--version"]), "version");
	assert.equal(handleCliArgs(["-V"]), "version");
	assert.equal(handleCliArgs([]), "tui");
});

test("shouldRunTui is false for help and version flags", () => {
	assert.equal(shouldRunTui(["--help"]), false);
	assert.equal(shouldRunTui(["--version"]), false);
	assert.equal(shouldRunTui([]), true);
});

function runBin(args: string[]) {
	const result = spawnSync(process.execPath, [bin, ...args], {
		encoding: "utf8",
	});
	return result;
}

test("tideview --version exits 0 and prints version", () => {
	const result = runBin(["--version"]);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /Tideview 0\.0\.1/);
});

test("tideview --help exits 0 and documents runtime requirements", () => {
	const result = runBin(["--help"]);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /See what you're running/);
	assert.match(result.stdout, /Node\.js >= 26\.4\.0/);
});
