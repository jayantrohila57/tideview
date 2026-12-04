import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { PUBLISHABLE_PACKAGES } from "./constants.js";
import { isPrereleaseVersion } from "./verify-changesets.js";

export interface PackValidationOptions {
	channel: "stable" | "canary";
	tarballPath: string;
	expectedName?: string;
}

export function validatePackManifest(
	root: string,
	options: PackValidationOptions,
): string[] {
	const errors: string[] = [];
	const tuiPkgPath = join(root, "apps", "tui", "package.json");
	if (!existsSync(tuiPkgPath)) {
		return ["apps/tui/package.json missing."];
	}
	const pkg = JSON.parse(readFileSync(tuiPkgPath, "utf8")) as Record<
		string,
		unknown
	>;
	const name = String(pkg.name);
	const version = String(pkg.version);

	if (!PUBLISHABLE_PACKAGES.has(name)) {
		errors.push(`Package ${name} is not approved for publication.`);
	}
	if (options.expectedName && name !== options.expectedName) {
		errors.push(`Expected package name ${options.expectedName}, got ${name}.`);
	}
	if (!existsSync(options.tarballPath)) {
		errors.push(`Tarball not found: ${options.tarballPath}`);
		return errors;
	}

	const isPrerelease = isPrereleaseVersion(version);
	if (options.channel === "stable" && isPrerelease) {
		errors.push(
			`Stable channel rejects prerelease version ${version} in package.json.`,
		);
	}
	if (options.channel === "canary" && !isPrerelease) {
		errors.push(
			`Canary check expects a snapshot/prerelease version but found ${version}.`,
		);
	}

	if (!pkg.bin || typeof pkg.bin !== "object") {
		errors.push("tideview package must define bin.tideview.");
	}
	if (!pkg.license) {
		errors.push("tideview package must include license.");
	}
	if (!pkg.engines || typeof pkg.engines !== "object") {
		errors.push("tideview package must declare engines.");
	}

	const mainBin = join(root, "apps", "tui", "dist", "main.js");
	if (!existsSync(mainBin)) {
		errors.push(
			"Build output apps/tui/dist/main.js missing — run pnpm exec turbo run build --filter=...tideview.",
		);
	}

	return errors;
}
