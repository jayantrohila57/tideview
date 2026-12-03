import assert from "node:assert/strict";
import { test as it } from "node:test";

const CONVENTIONAL_HEADER =
	/^(feat|fix|perf|refactor|docs|test|build|ci|chore|style|revert)(\([a-z0-9-]+\))?!?: .+/u;

const VALID = [
	"feat(tui): add welcome banner",
	"fix(web): resolve theme hydration",
	"chore(release): version packages",
	"ci(repo): enforce changesets",
	"docs: update releasing guide",
];

const INVALID = ["Add feature", "FEAT: loud", "wip", "feat: "];

for (const message of VALID) {
	it(`accepts commit message: ${message}`, () => {
		assert.ok(CONVENTIONAL_HEADER.test(message));
	});
}

for (const message of INVALID) {
	it(`rejects commit message: ${message}`, () => {
		assert.ok(!CONVENTIONAL_HEADER.test(message));
	});
}
