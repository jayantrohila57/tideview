import { dirname, relative, resolve } from "node:path";

import { isTypeScriptPathAlias, resolvePathAliasImport } from "./path-alias.js";
import type {
	ImportRef,
	WorkspaceCategory,
	WorkspacePackage,
} from "./types.js";

const PATH_SEGMENT_PATTERN = /[\\/]/u;

const WORKSPACE_ROOTS: WorkspaceCategory[] = [
	"apps",
	"modules",
	"packages",
	"plugins",
];

const FORBIDDEN_BY_CATEGORY: Partial<
	Record<WorkspaceCategory, WorkspaceCategory[]>
> = {
	packages: ["apps", "modules", "plugins"],
	modules: ["apps", "plugins"],
	plugins: ["apps", "modules"],
};

export function crossesWorkspaceBoundaryAtPath(
	targetPath: string,
	from: WorkspacePackage,
	root: string,
): string | null {
	const rel = relative(root, resolve(targetPath));
	const segments = rel.split(PATH_SEGMENT_PATTERN).filter(Boolean);
	if (segments.length === 0) {
		return null;
	}
	const [top] = segments;
	if (top === from.category) {
		return null;
	}
	if (WORKSPACE_ROOTS.includes(top as WorkspaceCategory)) {
		return `crosses into ${top}/`;
	}
	return null;
}

function crossesWorkspaceBoundary(
	specifier: string,
	fromFile: string,
	from: WorkspacePackage,
	root: string,
): string | null {
	if (!specifier.startsWith(".")) {
		return null;
	}
	const target = resolve(dirname(fromFile), specifier);
	return crossesWorkspaceBoundaryAtPath(target, from, root);
}

function isDeepWorkspaceImport(specifier: string): boolean {
	if (!specifier.startsWith("@tideview/")) {
		return false;
	}
	return specifier.includes("/src/") || specifier.includes("/dist/");
}

function isForbiddenCategoryImport(
	specifier: string,
	forbiddenTop: WorkspaceCategory,
): boolean {
	return (
		specifier.startsWith(`../${forbiddenTop}/`) ||
		specifier.startsWith(`../../${forbiddenTop}/`) ||
		specifier.includes(`/${forbiddenTop}/`)
	);
}

interface ImportRuleContext {
	root: string;
	ws: WorkspacePackage;
	file: string;
	relFile: string;
}

export function collectImportRefErrors(
	ctx: ImportRuleContext,
	ref: ImportRef,
): string[] {
	const errors: string[] = [];
	const spec = ref.specifier;
	const forbiddenTops = FORBIDDEN_BY_CATEGORY[ctx.ws.category] ?? [];

	if (isDeepWorkspaceImport(spec)) {
		errors.push(
			`${ctx.relFile}:${ref.line}: deep workspace import "${spec}" — use package exports only`,
		);
	}

	for (const top of forbiddenTops) {
		if (isForbiddenCategoryImport(spec, top)) {
			errors.push(
				`${ctx.relFile}:${ref.line}: ${ctx.ws.category} must not import from ${top} (${spec})`,
			);
		}
	}

	const cross = crossesWorkspaceBoundary(spec, ctx.file, ctx.ws, ctx.root);
	if (cross) {
		errors.push(
			`${ctx.relFile}:${ref.line}: relative import ${cross} (${spec})`,
		);
	}

	if (!isTypeScriptPathAlias(spec)) {
		return errors;
	}

	const resolved = resolvePathAliasImport(spec, ctx.file, ctx.ws.dir);
	if (!resolved) {
		return errors;
	}

	const aliasCross = crossesWorkspaceBoundaryAtPath(resolved, ctx.ws, ctx.root);
	if (aliasCross) {
		errors.push(
			`${ctx.relFile}:${ref.line}: path alias import ${aliasCross} (${spec})`,
		);
	}

	return errors;
}
