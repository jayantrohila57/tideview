import { execFileSync } from "node:child_process";

export function git(args: string[]): string {
	return execFileSync("git", args, {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	}).trimEnd();
}

export function stagedDiffNameOnly(): string[] {
	const out = git(["diff", "--cached", "--name-only"]);
	if (!out) {
		return [];
	}
	return out.split("\n").filter(Boolean);
}

export function stagedDiff(): string {
	return git(["diff", "--cached"]);
}

/** Reads a path from the index (including staged deletions). */
export function stagedFileContent(relPath: string): string | null {
	try {
		return git(["show", `:${relPath}`]);
	} catch {
		return null;
	}
}

export function workingTreeDiffNameOnly(): string[] {
	const out = git(["diff", "--name-only"]);
	if (!out) {
		return [];
	}
	return out.split("\n").filter(Boolean);
}
