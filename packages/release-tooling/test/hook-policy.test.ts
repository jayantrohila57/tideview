import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../../..", import.meta.url)));

it("commitlint rejects malformed commit message", () => {
	const result = spawnSync("pnpm", ["exec", "commitlint"], {
		cwd: root,
		input: "not a conventional commit\n",
		encoding: "utf8",
	});
	assert.notEqual(result.status, 0);
});

it("commitlint accepts conventional commit", () => {
	const result = spawnSync("pnpm", ["exec", "commitlint"], {
		cwd: root,
		input: "chore(release): validate hook policy fixture\n",
		encoding: "utf8",
	});
	assert.equal(result.status, 0);
});
