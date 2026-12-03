import { relative } from "node:path";

import { PUBLISHED_CLI_PACKAGE } from "./constants.js";
import { listWorkspacePackages } from "./workspaces.js";

/** Workspace directory prefixes (from repo root) that tideview depends on via workspace:*. */
export function tideviewWorkspaceDependencyPrefixes(root: string): string[] {
	const packages = listWorkspacePackages(root);
	const tui = packages.find((p) => p.packageName === PUBLISHED_CLI_PACKAGE);
	if (!tui) {
		return [];
	}
	const manifest = tui.pkg;
	const specBlocks = [
		manifest.dependencies,
		manifest.devDependencies,
		manifest.optionalDependencies,
	];
	const names = new Set<string>();
	for (const block of specBlocks) {
		if (!block || typeof block !== "object") {
			continue;
		}
		for (const [name, spec] of Object.entries(block)) {
			if (typeof spec === "string" && spec.startsWith("workspace:")) {
				names.add(name);
			}
		}
	}
	const prefixes: string[] = [];
	for (const pkg of packages) {
		if (names.has(pkg.packageName)) {
			const rel = relative(root, pkg.dir).split("\\").join("/");
			prefixes.push(`${rel}/`);
		}
	}
	return prefixes.sort();
}
