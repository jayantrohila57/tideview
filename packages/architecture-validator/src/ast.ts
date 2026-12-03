import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
import type {
	ImportRef,
	WorkspaceCategory,
	WorkspacePackage,
} from "./types.js";

const SOURCE_DIR_NAMES = ["src", "app", "test", "tests", "components", "lib"];

function walkSourceFiles(dir: string, files: string[] = []): string[] {
	if (!existsSync(dir)) return files;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (
				entry.name === "node_modules" ||
				entry.name === "dist" ||
				entry.name === ".next"
			) {
				continue;
			}
			walkSourceFiles(path, files);
		} else if (/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(entry.name)) {
			files.push(path);
		}
	}
	return files;
}

export function listPackageSourceFiles(ws: WorkspacePackage): string[] {
	const roots = SOURCE_DIR_NAMES.map((name) => join(ws.dir, name)).filter(
		existsSync,
	);
	const files: string[] = [];
	for (const root of roots) walkSourceFiles(root, files);
	return files;
}

export function extractImports(
	filePath: string,
	sourceText: string,
): ImportRef[] {
	const kind = filePath.endsWith(".tsx")
		? ts.ScriptKind.TSX
		: filePath.endsWith(".jsx")
			? ts.ScriptKind.JSX
			: ts.ScriptKind.TS;
	const sourceFile = ts.createSourceFile(
		filePath,
		sourceText,
		ts.ScriptTarget.Latest,
		true,
		kind,
	);
	const refs: ImportRef[] = [];

	const add = (specifier: string, kind: ImportRef["kind"], node: ts.Node) => {
		const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
		refs.push({ file: filePath, specifier, kind, line: line + 1 });
	};

	const visit = (node: ts.Node) => {
		if (
			ts.isImportDeclaration(node) &&
			node.moduleSpecifier &&
			ts.isStringLiteral(node.moduleSpecifier)
		) {
			add(node.moduleSpecifier.text, "import", node.moduleSpecifier);
		}
		if (
			ts.isExportDeclaration(node) &&
			node.moduleSpecifier &&
			ts.isStringLiteral(node.moduleSpecifier)
		) {
			add(node.moduleSpecifier.text, "export", node.moduleSpecifier);
		}
		if (ts.isCallExpression(node)) {
			if (
				node.expression.kind === ts.SyntaxKind.ImportKeyword &&
				node.arguments[0] &&
				ts.isStringLiteral(node.arguments[0])
			) {
				add(node.arguments[0].text, "dynamic", node.arguments[0]);
			}
		}
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === "require" &&
			node.arguments[0] &&
			ts.isStringLiteral(node.arguments[0])
		) {
			add(node.arguments[0].text, "require", node.arguments[0]);
		}
		ts.forEachChild(node, visit);
	};

	visit(sourceFile);
	return refs;
}

function fileHasUseClient(sourceText: string): boolean {
	return /^\s*["']use client["'];?/m.test(sourceText);
}

function crossesWorkspaceBoundary(
	specifier: string,
	fromFile: string,
	from: WorkspacePackage,
	root: string,
): string | null {
	if (!specifier.startsWith(".")) return null;
	const target = resolve(dirname(fromFile), specifier);
	const rel = relative(root, target);
	const segments = rel.split(/[\\/]/).filter(Boolean);
	if (segments.length === 0) return null;
	const top = segments[0];
	if (top === from.category) return null;
	if (WORKSPACE_ROOTS.includes(top as WorkspaceCategory)) {
		return `crosses into ${top}/`;
	}
	return null;
}

const WORKSPACE_ROOTS = ["apps", "modules", "packages", "plugins"];

function isDeepWorkspaceImport(specifier: string): boolean {
	if (!specifier.startsWith("@tideview/")) return false;
	return specifier.includes("/src/") || specifier.includes("/dist/");
}

const FORBIDDEN_BY_CATEGORY: Partial<
	Record<WorkspaceCategory, WorkspaceCategory[]>
> = {
	packages: ["apps", "modules", "plugins"],
	modules: ["apps", "plugins"],
	plugins: ["apps", "modules"],
};

export function verifyAstImports(
	root: string,
	workspaces: WorkspacePackage[],
): string[] {
	const errors: string[] = [];

	for (const ws of workspaces) {
		const forbiddenTops = FORBIDDEN_BY_CATEGORY[ws.category] ?? [];
		for (const file of listPackageSourceFiles(ws)) {
			const sourceText = readFileSync(file, "utf8");
			const refs = extractImports(file, sourceText);
			const relFile = relative(root, file);

			for (const ref of refs) {
				const spec = ref.specifier;

				if (isDeepWorkspaceImport(spec)) {
					errors.push(
						`${relFile}:${ref.line}: deep workspace import "${spec}" — use package exports only`,
					);
				}

				for (const top of forbiddenTops) {
					if (
						spec.startsWith(`../${top}/`) ||
						spec.startsWith(`../../${top}/`) ||
						spec.includes(`/${top}/`)
					) {
						errors.push(
							`${relFile}:${ref.line}: ${ws.category} must not import from ${top} (${spec})`,
						);
					}
				}

				const cross = crossesWorkspaceBoundary(spec, file, ws, root);
				if (cross) {
					errors.push(
						`${relFile}:${ref.line}: relative import ${cross} (${spec})`,
					);
				}
			}

			if (ws.packageName === "@tideview/web" && fileHasUseClient(sourceText)) {
				for (const ref of refs) {
					if (
						ref.specifier.startsWith("node:") ||
						ref.specifier === "fs" ||
						ref.specifier === "child_process"
					) {
						errors.push(
							`${relFile}:${ref.line}: client boundary must not import Node builtin (${ref.specifier})`,
						);
					}
				}
			}
		}
	}

	return errors;
}
