import { join } from "node:path";

import { verifyAstImports } from "./ast.js";
import type { WorkspacePackage } from "./types.js";
import {
	detectCycles,
	listWorkspacePackages,
	packageMap,
	verifyWorkspaceDependencies,
} from "./workspace.js";

export interface VerifyResult {
	ok: boolean;
	errors: string[];
	workspaces: WorkspacePackage[];
}

export function verifyArchitecture(root = process.cwd()): VerifyResult {
	const workspaces = listWorkspacePackages(root);
	const byName = packageMap(workspaces);
	const errors = [
		...verifyWorkspaceDependencies(workspaces, byName),
		...detectCycles(workspaces, byName),
		...verifyAstImports(root, workspaces),
	];
	return { ok: errors.length === 0, errors, workspaces };
}

export function formatVerifyResult(result: VerifyResult, root: string): string {
	if (result.ok) {
		return `Architecture verification passed (${result.workspaces.length} workspace packages).\n`;
	}
	const lines = ["Architecture verification failed:"];
	for (const err of result.errors) {
		lines.push(`  - ${err}`);
	}
	lines.push(`Root: ${join(root)}`);
	return `${lines.join("\n")}\n`;
}
