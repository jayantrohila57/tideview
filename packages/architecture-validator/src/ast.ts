import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import ts from "typescript";

import { collectImportRefErrors } from "./import-rules.js";
import type { ImportRef, WorkspacePackage } from "./types.js";

const SOURCE_DIR_NAMES = ["src", "app", "test", "tests", "components", "lib"];
const SOURCE_FILE_PATTERN = /\.(?<ext>ts|tsx|mts|cts|js|jsx|mjs|cjs)$/u;
const USE_CLIENT_PATTERN = /^\s*["']use client["'];?/mu;

function scriptKindFromPath(filePath: string): ts.ScriptKind {
	if (filePath.endsWith(".tsx")) {
		return ts.ScriptKind.TSX;
	}
	if (filePath.endsWith(".jsx")) {
		return ts.ScriptKind.JSX;
	}
	return ts.ScriptKind.TS;
}

function walkSourceFiles(dir: string, files: string[] = []): string[] {
	if (!existsSync(dir)) {
		return files;
	}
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
		} else if (SOURCE_FILE_PATTERN.test(entry.name)) {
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
	for (const root of roots) {
		walkSourceFiles(root, files);
	}
	return files;
}

export function extractImports(
	filePath: string,
	sourceText: string,
): ImportRef[] {
	const sourceFile = ts.createSourceFile(
		filePath,
		sourceText,
		ts.ScriptTarget.Latest,
		true,
		scriptKindFromPath(filePath),
	);
	const refs: ImportRef[] = [];

	const add = (
		specifier: string,
		importKind: ImportRef["kind"],
		node: ts.Node,
	) => {
		const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
		refs.push({ file: filePath, specifier, kind: importKind, line: line + 1 });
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
		if (
			ts.isCallExpression(node) &&
			node.expression.kind === ts.SyntaxKind.ImportKeyword &&
			node.arguments[0] &&
			ts.isStringLiteral(node.arguments[0])
		) {
			add(node.arguments[0].text, "dynamic", node.arguments[0]);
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
	return USE_CLIENT_PATTERN.test(sourceText);
}

function collectImportErrorsForFile(
	root: string,
	ws: WorkspacePackage,
	file: string,
	refs: ImportRef[],
): string[] {
	const relFile = relative(root, file);
	const ctx = { root, ws, file, relFile };
	const errors: string[] = [];

	for (const ref of refs) {
		errors.push(...collectImportRefErrors(ctx, ref));
	}

	return errors;
}

function collectClientBoundaryErrors(
	file: string,
	refs: ImportRef[],
	root: string,
): string[] {
	const errors: string[] = [];
	const relFile = relative(root, file);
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
	return errors;
}

export function verifyAstImports(
	root: string,
	workspaces: WorkspacePackage[],
): string[] {
	const errors: string[] = [];

	for (const ws of workspaces) {
		for (const file of listPackageSourceFiles(ws)) {
			const sourceText = readFileSync(file, "utf8");
			const refs = extractImports(file, sourceText);

			errors.push(...collectImportErrorsForFile(root, ws, file, refs));

			if (ws.packageName === "@tideview/web" && fileHasUseClient(sourceText)) {
				errors.push(...collectClientBoundaryErrors(file, refs, root));
			}
		}
	}

	return errors;
}
