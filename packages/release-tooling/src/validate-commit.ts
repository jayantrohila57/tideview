import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import process from "node:process";

import { stagedDiffNameOnly, workingTreeDiffNameOnly } from "./git.js";

export function stagedFilesWithUnstagedOverlap(): string[] {
	const staged = new Set(stagedDiffNameOnly());
	const unstaged = workingTreeDiffNameOnly();
	return unstaged.filter((file) => staged.has(file));
}

export function verifyStagedCommitIntegrity(): string[] {
	const overlap = stagedFilesWithUnstagedOverlap();
	if (overlap.length === 0) {
		return [];
	}
	return [
		"Staged files also have unstaged changes (commit would not match validated tree):",
		...overlap.map((f) => `  ${f}`),
		"Stage the complete file contents or revert unstaged edits before committing.",
	];
}

export function runFullValidate(root: string, label: string): string[] {
	const result = spawnSync("pnpm", ["validate"], {
		cwd: root,
		stdio: "pipe",
		encoding: "utf8",
		env: {
			...process.env,
			FORCE_COLOR: "0",
		},
	});
	if (result.status === 0) {
		process.stdout.write(`${label}: pnpm validate OK.\n`);
		return [];
	}
	const detail = [result.stdout, result.stderr]
		.filter(Boolean)
		.join("\n")
		.trim();
	return [
		`${label}: pnpm validate failed (exit ${result.status ?? 1}).`,
		detail ? detail.slice(-8000) : "",
	];
}

export function validateCommit(root: string): string[] {
	const resolved = resolve(root);
	const errors = verifyStagedCommitIntegrity();
	if (errors.length > 0) {
		return errors;
	}
	return runFullValidate(resolved, "Final commit validation");
}
