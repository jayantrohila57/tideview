import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as it } from "node:test";

import { extractImports, verifyAstImports } from "../src/ast.js";
import {
	detectCycles,
	listWorkspacePackages,
	packageMap,
	verifyWorkspaceDependencies,
} from "../src/workspace.js";

it("extractImports finds static and dynamic imports", () => {
	const source = `
import { a } from "./a.js";
export { b } from "../modules/foo";
const c = await import("./dynamic.js");
`;
	const refs = extractImports("file.ts", source);
	const expectedImportCount = 3;
	assert.equal(refs.length, expectedImportCount);
	assert.ok(refs.some((r) => r.kind === "import"));
	assert.ok(refs.some((r) => r.kind === "export"));
	assert.ok(refs.some((r) => r.kind === "dynamic"));
});

it("workspace dependency rules reject packages -> apps", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-arch-"));
	try {
		mkdirSync(join(root, "packages", "bad"), { recursive: true });
		writeFileSync(
			join(root, "packages", "bad", "package.json"),
			JSON.stringify({
				name: "@tideview/bad",
				dependencies: { tideview: "workspace:*" },
			}),
		);
		mkdirSync(join(root, "apps", "tui"), { recursive: true });
		writeFileSync(
			join(root, "apps", "tui", "package.json"),
			JSON.stringify({ name: "tideview" }),
		);
		const workspaces = listWorkspacePackages(root);
		const errors = verifyWorkspaceDependencies(
			workspaces,
			packageMap(workspaces),
		);
		assert.ok(errors.some((e) => e.includes("packages") && e.includes("apps")));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

it("AST import analysis flags path alias crossing workspace boundary", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-arch-"));
	try {
		mkdirSync(join(root, "apps", "web", "lib"), { recursive: true });
		mkdirSync(join(root, "packages", "peek", "src"), { recursive: true });
		writeFileSync(
			join(root, "packages", "peek", "package.json"),
			JSON.stringify({ name: "@tideview/peek" }),
		);
		writeFileSync(
			join(root, "packages", "peek", "src", "index.ts"),
			"export const peek = 1;\n",
		);
		writeFileSync(
			join(root, "apps", "web", "package.json"),
			JSON.stringify({ name: "@tideview/web" }),
		);
		writeFileSync(
			join(root, "apps", "web", "tsconfig.json"),
			JSON.stringify({
				compilerOptions: {
					baseUrl: ".",
					paths: {
						"@/*": ["./*"],
						"@peek/*": ["../../packages/peek/*"],
					},
					moduleResolution: "bundler",
				},
			}),
		);
		writeFileSync(
			join(root, "apps", "web", "lib", "bad.ts"),
			'import { peek } from "@peek/src/index";\nexport const x = peek;\n',
		);
		const workspaces = listWorkspacePackages(root);
		const errors = verifyAstImports(root, workspaces);
		assert.ok(
			errors.some(
				(e) => e.includes("path alias import") && e.includes("packages/"),
			),
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

it("AST import analysis flags client node imports", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-arch-"));
	try {
		mkdirSync(join(root, "apps", "web", "components"), { recursive: true });
		writeFileSync(
			join(root, "apps", "web", "package.json"),
			JSON.stringify({ name: "@tideview/web" }),
		);
		const clientFile = join(root, "apps", "web", "components", "Client.tsx");
		writeFileSync(
			clientFile,
			`'use client';\nimport fs from "node:fs";\nexport const x = 1;\n`,
		);
		const workspaces = listWorkspacePackages(root);
		const errors = verifyAstImports(root, workspaces);
		assert.ok(
			errors.some(
				(e) => e.includes("client boundary") && e.includes("node:fs"),
			),
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

it("detectCycles reports workspace cycles", () => {
	const root = mkdtempSync(join(tmpdir(), "tv-arch-"));
	try {
		for (const [name, deps] of [
			["@tideview/a", { "@tideview/b": "workspace:*" }],
			["@tideview/b", { "@tideview/a": "workspace:*" }],
		] as const) {
			const dir = join(root, "packages", name.replace("@tideview/", ""));
			mkdirSync(dir, { recursive: true });
			writeFileSync(
				join(dir, "package.json"),
				JSON.stringify({ name, dependencies: deps }),
			);
		}
		const workspaces = listWorkspacePackages(root);
		const errors = detectCycles(workspaces, packageMap(workspaces));
		assert.ok(errors.some((e) => e.includes("Circular")));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
