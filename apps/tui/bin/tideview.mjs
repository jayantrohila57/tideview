#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = dirname(fileURLToPath(import.meta.url));
const entry = join(packageDir, "..", "dist", "main.js");

if (!existsSync(entry)) {
	process.stderr.write(
		`tideview: build output missing (${entry}). Reinstall the package.\n`,
	);
	process.exit(1);
}

const args = process.argv.slice(2);
const bunCheck = spawnSync("bun", ["--version"], {
	stdio: "ignore",
});

const runner =
	bunCheck.error === undefined && bunCheck.status === 0
		? spawnSync("bun", [entry, ...args], { stdio: "inherit" })
		: spawnSync(process.execPath, ["--experimental-ffi", entry, ...args], {
				stdio: "inherit",
			});

process.exit(runner.status ?? 1);
