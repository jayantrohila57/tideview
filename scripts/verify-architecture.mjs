#!/usr/bin/env node
/**
 * Tideview workspace boundary checks.
 * Validates package.json dependency rules and forbidden source imports.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const WORKSPACE_ROOTS = ["apps", "modules", "packages", "plugins"];

const ALLOWED_DEPS = {
	apps: new Set(["modules", "packages", "plugins"]),
	modules: new Set(["packages"]),
	plugins: new Set(["packages"]),
	packages: new Set(["packages"]),
};

const SOURCE_GLOBS = ["src", "test", "tests"];

/** @type {Map<string, { category: string, dir: string, name: string }>} */
const byPackageName = new Map();

function listWorkspacePackages() {
	/** @type {{ category: string, dir: string, pkg: Record<string, unknown>, file: string }[]} */
	const found = [];
	for (const category of WORKSPACE_ROOTS) {
		const base = join(ROOT, category);
		if (!existsSync(base)) continue;
		for (const entry of readdirSync(base, { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const dir = join(base, entry.name);
			const file = join(dir, "package.json");
			if (!existsSync(file)) continue;
			const pkg = JSON.parse(readFileSync(file, "utf8"));
			found.push({ category, dir, pkg, file });
			if (typeof pkg.name === "string") {
				byPackageName.set(pkg.name, {
					category,
					dir,
					name: entry.name,
				});
			}
		}
	}
	return found;
}

function collectDeps(pkg) {
	const names = new Set();
	for (const field of [
		"dependencies",
		"devDependencies",
		"peerDependencies",
		"optionalDependencies",
	]) {
		const block = pkg[field];
		if (!block || typeof block !== "object") continue;
		for (const name of Object.keys(block)) {
			names.add(name);
		}
	}
	return names;
}

function verifyPackageDependencies(workspaces) {
	const errors = [];
	for (const ws of workspaces) {
		const allowed = ALLOWED_DEPS[ws.category];
		if (!allowed) {
			errors.push(`Unknown workspace category: ${ws.category}`);
			continue;
		}
		const deps = collectDeps(ws.pkg);
		for (const dep of deps) {
			const target = byPackageName.get(dep);
			if (!target) continue;
			if (target.category === ws.category && ws.category === "apps") {
				errors.push(
					`${ws.pkg.name}: apps must not depend on other apps (${dep}).`,
				);
				continue;
			}
			if (!allowed.has(target.category)) {
				errors.push(
					`${ws.pkg.name} (${ws.category}) must not depend on ${dep} (${target.category}).`,
				);
			}
			if (
				ws.category === "plugins" &&
				target.category === "plugins" &&
				target.dir !== ws.dir
			) {
				errors.push(
					`${ws.pkg.name}: plugins must not depend on other concrete plugins (${dep}).`,
				);
			}
		}
	}
	return errors;
}

function walkFiles(dir, files = []) {
	if (!existsSync(dir)) return files;
	for (const name of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, name.name);
		if (name.isDirectory()) {
			if (name.name === "node_modules" || name.name === "dist") continue;
			walkFiles(path, files);
		} else if (/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(name.name)) {
			files.push(path);
		}
	}
	return files;
}

const FORBIDDEN_IMPORT = [
	{
		from: "packages",
		pattern: /from\s+["'](?:\.\.\/)*apps\//,
		message: "packages must not import from apps",
	},
	{
		from: "packages",
		pattern: /from\s+["'](?:\.\.\/)*modules\//,
		message: "packages must not import from modules",
	},
	{
		from: "packages",
		pattern: /from\s+["'](?:\.\.\/)*plugins\//,
		message: "packages must not import from plugins",
	},
	{
		from: "modules",
		pattern: /from\s+["'](?:\.\.\/)*apps\//,
		message: "modules must not import from apps",
	},
	{
		from: "modules",
		pattern: /from\s+["'](?:\.\.\/)*plugins\//,
		message: "modules must not import from concrete plugins",
	},
	{
		from: "plugins",
		pattern: /from\s+["'](?:\.\.\/)*apps\//,
		message: "plugins must not import from apps",
	},
	{
		from: "plugins",
		pattern: /from\s+["'](?:\.\.\/)*modules\//,
		message: "plugins must not import from modules",
	},
];

function verifySourceImports(workspaces) {
	const errors = [];
	for (const ws of workspaces) {
		const rules = FORBIDDEN_IMPORT.filter((r) => r.from === ws.category);
		if (rules.length === 0) continue;
		const sourceRoots = SOURCE_GLOBS.map((d) => join(ws.dir, d)).filter(
			existsSync,
		);
		for (const root of sourceRoots) {
			for (const file of walkFiles(root)) {
				const content = readFileSync(file, "utf8");
				for (const rule of rules) {
					if (rule.pattern.test(content)) {
						errors.push(`${relative(ROOT, file)}: ${rule.message}`);
					}
				}
			}
		}
	}
	return errors;
}

function detectCycles(workspaces) {
	const graph = new Map();
	for (const ws of workspaces) {
		const name = ws.pkg.name;
		if (typeof name !== "string") continue;
		const edges = [];
		for (const dep of collectDeps(ws.pkg)) {
			if (byPackageName.has(dep)) edges.push(dep);
		}
		graph.set(name, edges);
	}
	const visiting = new Set();
	const visited = new Set();
	/** @type {string[]} */
	const stack = [];
	const errors = [];

	function dfs(node) {
		if (visiting.has(node)) {
			const cycleStart = stack.indexOf(node);
			const cycle = stack.slice(cycleStart).concat(node);
			errors.push(`Circular workspace dependency: ${cycle.join(" → ")}`);
			return;
		}
		if (visited.has(node)) return;
		visiting.add(node);
		stack.push(node);
		for (const next of graph.get(node) ?? []) {
			dfs(next);
		}
		stack.pop();
		visiting.delete(node);
		visited.add(node);
	}
	for (const node of graph.keys()) dfs(node);
	return errors;
}

const workspaces = listWorkspacePackages();
const errors = [
	...verifyPackageDependencies(workspaces),
	...verifySourceImports(workspaces),
	...detectCycles(workspaces),
];

if (errors.length > 0) {
	process.stderr.write("Architecture verification failed:\n");
	for (const err of errors) {
		process.stderr.write(`  - ${err}\n`);
	}
	process.exit(1);
}

process.stdout.write(
	`Architecture verification passed (${workspaces.length} workspace packages).\n`,
);
