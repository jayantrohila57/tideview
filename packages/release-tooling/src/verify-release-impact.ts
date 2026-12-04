import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
	DOCS_ONLY_PREFIXES,
	NO_RELEASE_ASSESSMENT_PATH,
	PUBLISHED_CLI_PACKAGE,
	RELEASE_IMPACT_PATH_PREFIXES,
} from "./constants.js";
import { stagedDiffNameOnly } from "./git.js";
import { computeStagedFingerprint } from "./release-impact-fingerprint.js";
import { tideviewWorkspaceDependencyPrefixes } from "./tideview-deps.js";
import { listChangesetFiles } from "./verify-changesets.js";

interface NoReleaseAssessment {
	assessedAt: string;
	impact: "none" | "patch" | "minor" | "major";
	reason: string;
	packages: string[];
	stagedFingerprint?: string;
	stagedPaths?: string[];
}

export function pathRequiresReleaseImpactAtRoot(
	root: string,
	filePath: string,
): boolean {
	if (filePath.startsWith(".changeset/")) {
		return false;
	}
	if (filePath.startsWith(".release-impact/")) {
		return false;
	}
	if (filePath.startsWith("packages/release-tooling/")) {
		return false;
	}
	for (const prefix of DOCS_ONLY_PREFIXES) {
		if (filePath === prefix || filePath.startsWith(prefix)) {
			return false;
		}
	}
	for (const prefix of RELEASE_IMPACT_PATH_PREFIXES) {
		if (filePath.startsWith(prefix) || filePath === prefix) {
			return true;
		}
	}
	for (const prefix of tideviewWorkspaceDependencyPrefixes(root)) {
		if (filePath.startsWith(prefix)) {
			return true;
		}
	}
	return false;
}

function loadNoRelease(root: string): NoReleaseAssessment | null {
	const path = join(root, NO_RELEASE_ASSESSMENT_PATH);
	if (!existsSync(path)) {
		return null;
	}
	try {
		return JSON.parse(readFileSync(path, "utf8")) as NoReleaseAssessment;
	} catch {
		return null;
	}
}

function changesetTargetsPackage(
	filePath: string,
	packageName: string,
): boolean {
	const content = readFileSync(filePath, "utf8");
	return content.includes(`"${packageName}":`);
}

function stagedIncludesTideviewChangeset(
	root: string,
	staged: string[],
): boolean {
	return staged.some(
		(p) =>
			p.startsWith(".changeset/") &&
			p.endsWith(".md") &&
			p !== ".changeset/README.md" &&
			changesetTargetsPackage(join(root, p), PUBLISHED_CLI_PACKAGE),
	);
}

function pendingTideviewChangeset(root: string): boolean {
	return listChangesetFiles(join(root, ".changeset")).some((file) =>
		changesetTargetsPackage(file, PUBLISHED_CLI_PACKAGE),
	);
}

function transitiveDependencyTouched(root: string, staged: string[]): boolean {
	const prefixes = tideviewWorkspaceDependencyPrefixes(root);
	return staged.some((p) => prefixes.some((prefix) => p.startsWith(prefix)));
}

export function releaseImpactStagedPaths(
	root: string,
	staged: string[],
): string[] {
	return staged.filter((p) => pathRequiresReleaseImpactAtRoot(root, p));
}

export function verifyReleaseImpact(root: string): string[] {
	const staged = stagedDiffNameOnly();
	if (staged.length === 0) {
		return [];
	}

	const impactPaths = releaseImpactStagedPaths(root, staged);
	const needsImpact = impactPaths.length > 0;
	const transitive = transitiveDependencyTouched(root, staged);

	if (!(needsImpact || transitive)) {
		return [];
	}

	const hasNewTideviewChangeset = stagedIncludesTideviewChangeset(root, staged);
	const existingPendingTideview = pendingTideviewChangeset(root);
	const hasNewChangeset = staged.some(
		(p) =>
			p.startsWith(".changeset/") &&
			p.endsWith(".md") &&
			p !== ".changeset/README.md",
	);
	const existingPending =
		listChangesetFiles(join(root, ".changeset")).length > 0;
	const noReleaseUpdated = staged.includes(NO_RELEASE_ASSESSMENT_PATH);

	const requiresPublicChangeset =
		transitive || impactPaths.some((p) => p.startsWith("apps/cli/"));

	if (
		requiresPublicChangeset &&
		!(hasNewTideviewChangeset || existingPendingTideview)
	) {
		if (!noReleaseUpdated) {
			return [
				`Staged changes affect ${PUBLISHED_CLI_PACKAGE} or its workspace dependencies — add a Changeset for "${PUBLISHED_CLI_PACKAGE}" or document why none is required.`,
			];
		}
		if (loadNoRelease(root)?.impact !== "none") {
			return [
				`Transitive or CLI changes cannot use no-release assessment with non-none impact without a Changeset for ${PUBLISHED_CLI_PACKAGE}.`,
			];
		}
	}

	if (hasNewChangeset || existingPending || noReleaseUpdated) {
		if (noReleaseUpdated) {
			const assessment = loadNoRelease(root);
			if (!assessment) {
				return [`${NO_RELEASE_ASSESSMENT_PATH} is invalid JSON.`];
			}
			if (!assessment.reason.trim()) {
				return [`${NO_RELEASE_ASSESSMENT_PATH}: reason is required.`];
			}
			if (assessment.impact !== "none" && !hasNewChangeset) {
				return [
					`${NO_RELEASE_ASSESSMENT_PATH} claims ${assessment.impact} impact but no Changeset was added.`,
				];
			}
			const fingerprint = computeStagedFingerprint(impactPaths);
			if (!assessment.stagedFingerprint) {
				return [
					`${NO_RELEASE_ASSESSMENT_PATH}: stagedFingerprint is required (prevents reuse across commits).`,
				];
			}
			if (assessment.stagedFingerprint !== fingerprint) {
				return [
					`${NO_RELEASE_ASSESSMENT_PATH}: stagedFingerprint does not match staged release-impact paths. Update the assessment for this commit.`,
				];
			}
			if (assessment.stagedPaths) {
				const expected = [...impactPaths].sort((a, b) => a.localeCompare(b));
				const recorded = [...assessment.stagedPaths].sort((a, b) =>
					a.localeCompare(b),
				);
				if (expected.join("\n") !== recorded.join("\n")) {
					return [
						`${NO_RELEASE_ASSESSMENT_PATH}: stagedPaths do not match current staged release-impact files.`,
					];
				}
			}
		} else if (needsImpact && !hasNewChangeset && !existingPending) {
			return [
				`Staged release-impact changes require an updated ${NO_RELEASE_ASSESSMENT_PATH} (staged) with matching stagedFingerprint, or a Changeset.`,
			];
		}
		return [];
	}

	return [
		"Staged changes affect release-impact paths but no Changeset or updated .release-impact/no-release.json was staged. Run `pnpm changeset` or document no-release impact.",
	];
}
