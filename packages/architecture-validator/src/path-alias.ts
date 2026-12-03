import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

/** TypeScript path aliases (`@/`, `#`, etc.) — not workspace package names. */
const TS_PATH_ALIAS_PATTERN = /^[@#$%~]/u;

const compilerOptionsCache = new Map<string, ts.CompilerOptions | undefined>();

export function loadCompilerOptions(
	packageDir: string,
): ts.CompilerOptions | undefined {
	if (compilerOptionsCache.has(packageDir)) {
		return compilerOptionsCache.get(packageDir);
	}

	const configPath = join(packageDir, "tsconfig.json");
	let options: ts.CompilerOptions | undefined;
	if (existsSync(configPath)) {
		const readResult = ts.readConfigFile(configPath, (path) =>
			readFileSync(path, "utf8"),
		);
		if (!readResult.error) {
			const parsed = ts.parseJsonConfigFileContent(
				readResult.config,
				ts.sys,
				packageDir,
				undefined,
				configPath,
			);
			({ options } = parsed);
		}
	}

	compilerOptionsCache.set(packageDir, options);
	return options;
}

export function isTypeScriptPathAlias(specifier: string): boolean {
	if (specifier.startsWith("@tideview/")) {
		return false;
	}
	return TS_PATH_ALIAS_PATTERN.test(specifier);
}

export function resolvePathAliasImport(
	specifier: string,
	containingFile: string,
	packageDir: string,
): string | null {
	const options = loadCompilerOptions(packageDir);
	if (!options) {
		return null;
	}
	const result = ts.resolveModuleName(
		specifier,
		containingFile,
		{ ...options, noEmit: true },
		ts.sys,
	);
	const resolved = result.resolvedModule?.resolvedFileName;
	if (!resolved || resolved.includes("node_modules")) {
		return null;
	}
	return resolved;
}
