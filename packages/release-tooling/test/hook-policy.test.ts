import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../../..", import.meta.url)));

function runCommitlint(message: string) {
	return spawnSync("pnpm", ["exec", "commitlint"], {
		cwd: root,
		input: `${message}\n`,
		encoding: "utf8",
		shell: process.platform === "win32",
	});
}

it("commitlint rejects malformed commit message", () => {
	const result = runCommitlint("not a conventional commit");
	assert.notEqual(result.status, 0);
});

it("commitlint accepts conventional commit", () => {
	const result = runCommitlint("chore(release): validate hook policy fixture");
	assert.equal(result.status, 0, result.stderr);
});
