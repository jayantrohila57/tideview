import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import semverValid from "semver/functions/valid.js";

import { PUBLISHABLE_PACKAGES } from "./constants.js";
import { stagedDiff } from "./git.js";
import { listWorkspacePackages } from "./workspaces.js";

const VERSION_LINE_PATTERN = /^\+?\s*"version"\s*:\s*"([^"]+)"\s*,?\s*$/mu;

function assertRootPolicy(
	rootName: string,
	rootPrivate: boolean,
	errors: string[],
): void {
	if (rootName !== "@tideview/monorepo") {
		errors.push('Root package must be named "@tideview/monorepo".');
	}
	if (!rootPrivate) {
		errors.push("Root monorepo package must remain private.");
	}
}

function checkWorkspaceVersionPolicy(
	ws: ReturnType<typeof listWorkspacePackages>[number],
): string[] {
	const errors: string[] = [];
	if (!semverValid(ws.version)) {
		errors.push(`${ws.packageName}: invalid semver "${ws.version}".`);
	}
	if (ws.packageName === "@tideview/web" && !ws.private) {
		errors.push("@tideview/web must remain private.");
	}
	if (!PUBLISHABLE_PACKAGES.has(ws.packageName)) {
		if (!ws.private && ws.category !== "apps") {
			errors.push(
				`${ws.packageName}: only approved public packages may be non-private.`,
			);
		}
		return errors;
	}
	if (ws.private) {
		errors.push(`${ws.packageName}: published packages cannot be private.`);
	}
	if (!ws.pkg.publishConfig) {
		errors.push(
			`${ws.packageName}: missing publishConfig for public npm release.`,
		);
	}
	return errors;
}

function assertPublishablePolicies(
	workspaces: ReturnType<typeof listWorkspacePackages>,
	errors: string[],
): void {
	for (const ws of workspaces) {
		errors.push(...checkWorkspaceVersionPolicy(ws));
	}
}

function stagedVersionBumpsWithoutChangeset(): string[] {
	const diff = stagedDiff();
	if (!diff) {
		return [];
	}
	const errors: string[] = [];
	const hasChangeset =
		diff.includes("diff --git a/.changeset/") || diff.includes("CHANGELOG.md");
	const hasReleaseVersionScript = diff.includes("chore(release)");

	for (const line of diff.split("\n")) {
		if (!line.startsWith("+") || line.startsWith("+++")) {
			continue;
		}
		const match = VERSION_LINE_PATTERN.exec(line);
		if (!match) {
			continue;
		}
		if (hasChangeset || hasReleaseVersionScript) {
			continue;
		}
		errors.push(
			`Unauthorized staged package.json version bump (${match[1]}). Use Changesets (version PR) or release workflow — do not edit versions manually.`,
		);
	}
	return errors;
}

export function verifyVersions(root: string): string[] {
	const errors: string[] = [];
	const rootPkgPath = join(root, "package.json");
	if (!existsSync(rootPkgPath)) {
		return ["Missing root package.json."];
	}
	const rootPkg = JSON.parse(readFileSync(rootPkgPath, "utf8")) as Record<
		string,
		unknown
	>;
	assertRootPolicy(String(rootPkg.name), Boolean(rootPkg.private), errors);

	const workspaces = listWorkspacePackages(root);
	assertPublishablePolicies(workspaces, errors);
	errors.push(...stagedVersionBumpsWithoutChangeset());

	return errors;
}
