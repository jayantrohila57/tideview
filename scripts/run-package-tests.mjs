import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

const TEST_FILE_PATTERN = /\.test\.tsx?$/u;

/**
 * @param {string} dir
 * @returns {string[]}
 */
function collectTestFiles(dir) {
	const files = [];
	if (!existsSync(dir)) {
		return files;
	}
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectTestFiles(fullPath));
			continue;
		}
		if (TEST_FILE_PATTERN.test(entry.name)) {
			files.push(fullPath);
		}
	}
	return files;
}

const testDirArg = process.argv[2] ?? "test";
const packageRoot = process.cwd();
const testRoot = resolve(packageRoot, testDirArg);

if (!existsSync(testRoot)) {
	process.stderr.write(`Expected test directory missing: ${testRoot}\n`);
	process.exit(1);
}

const testFiles = collectTestFiles(testRoot).sort((a, b) => a.localeCompare(b));

if (testFiles.length === 0) {
	process.stderr.write(
		`No test files (*.test.ts, *.test.tsx) found under ${testRoot}\n`,
	);
	process.exit(1);
}

process.stdout.write(
	`Running ${testFiles.length} test file(s) with ${process.version}\n`,
);

const child = spawnSync(
	process.execPath,
	["--import", "tsx", "--test", ...testFiles],
	{ cwd: packageRoot, env: process.env, stdio: "inherit" },
);

process.exit(child.status ?? 1);
