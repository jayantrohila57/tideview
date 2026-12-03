import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { WorkspaceCategory, WorkspacePackage } from "./types.js";

export const WORKSPACE_ROOTS: WorkspaceCategory[] = [
	"apps",
	"modules",
	"packages",
	"plugins",
];

const ALLOWED_DEPS: Record<WorkspaceCategory, Set<WorkspaceCategory>> = {
	apps: new Set(["modules", "packages", "plugins"]),
	modules: new Set(["packages"]),
	plugins: new Set(["packages"]),
	packages: new Set(["packages"]),
};

export function listWorkspacePackages(root: string): WorkspacePackage[] {
	const found: WorkspacePackage[] = [];
	for (const category of WORKSPACE_ROOTS) {
		const base = join(root, category);
		if (!existsSync(base)) {
			continue;
		}
		for (const entry of readdirSync(base, { withFileTypes: true })) {
			if (!entry.isDirectory()) {
				continue;
			}
			const dir = join(base, entry.name);
			const file = join(dir, "package.json");
			if (!existsSync(file)) {
				continue;
			}
			const pkg = JSON.parse(readFileSync(file, "utf8")) as Record<
				string,
				unknown
			>;
			const packageName = typeof pkg.name === "string" ? pkg.name : entry.name;
			found.push({ category, dir, name: entry.name, packageName, pkg });
		}
	}
	return found;
}

export function packageMap(
	workspaces: WorkspacePackage[],
): Map<string, WorkspacePackage> {
	return new Map(workspaces.map((ws) => [ws.packageName, ws]));
}

export function collectDeps(pkg: Record<string, unknown>): Set<string> {
	const names = new Set<string>();
	for (const field of [
		"dependencies",
		"devDependencies",
		"peerDependencies",
		"optionalDependencies",
	]) {
		const block = pkg[field];
		if (!block || typeof block !== "object") {
			continue;
		}
		for (const name of Object.keys(block as Record<string, string>)) {
			names.add(name);
		}
	}
	return names;
}

function verifyDepEdge(
	ws: WorkspacePackage,
	dep: string,
	target: WorkspacePackage,
): string | null {
	if (target.category === ws.category && ws.category === "apps") {
		return `${ws.packageName}: apps must not depend on other apps (${dep}).`;
	}
	const allowed = ALLOWED_DEPS[ws.category];
	if (allowed === undefined) {
		return null;
	}
	if (!allowed.has(target.category)) {
		return `${ws.packageName} (${ws.category}) must not depend on ${dep} (${target.category}).`;
	}
	if (
		ws.category === "plugins" &&
		target.category === "plugins" &&
		target.dir !== ws.dir
	) {
		return `${ws.packageName}: plugins must not depend on other concrete plugins (${dep}).`;
	}
	return null;
}

export function verifyWorkspaceDependencies(
	workspaces: WorkspacePackage[],
	byName: Map<string, WorkspacePackage>,
): string[] {
	const errors: string[] = [];
	for (const ws of workspaces) {
		for (const dep of collectDeps(ws.pkg)) {
			const target = byName.get(dep);
			if (!target) {
				continue;
			}
			const message = verifyDepEdge(ws, dep, target);
			if (message) {
				errors.push(message);
			}
		}
	}
	return errors;
}

export function detectCycles(
	workspaces: WorkspacePackage[],
	byName: Map<string, WorkspacePackage>,
): string[] {
	const graph = new Map<string, string[]>();
	for (const ws of workspaces) {
		const edges: string[] = [];
		for (const dep of collectDeps(ws.pkg)) {
			if (byName.has(dep)) {
				edges.push(dep);
			}
		}
		graph.set(ws.packageName, edges);
	}

	const visiting = new Set<string>();
	const visited = new Set<string>();
	const stack: string[] = [];
	const errors: string[] = [];

	const dfs = (node: string) => {
		if (visiting.has(node)) {
			const start = stack.indexOf(node);
			errors.push(
				`Circular workspace dependency: ${stack.slice(start).concat(node).join(" → ")}`,
			);
			return;
		}
		if (visited.has(node)) {
			return;
		}
		visiting.add(node);
		stack.push(node);
		for (const next of graph.get(node) ?? []) {
			dfs(next);
		}
		stack.pop();
		visiting.delete(node);
		visited.add(node);
	};

	for (const node of graph.keys()) {
		dfs(node);
	}
	return errors;
}
