import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
	DOCS_ONLY_PREFIXES,
	NO_RELEASE_ASSESSMENT_PATH,
	PUBLISHED_CLI_PACKAGE,
	RELEASE_IMPACT_PATH_PREFIXES,
} from "./constants.js";
import { stagedDiff, stagedDiffNameOnly, stagedFileContent } from "./git.js";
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

function changesetContentTargetsPackage(
	content: string,
	packageName: string,
): boolean {
	return content.includes(`"${packageName}":`);
}

function readChangesetContent(root: string, relPath: string): string | null {
	const fromIndex = stagedFileContent(relPath);
	if (fromIndex !== null) {
		return fromIndex;
	}
	const fullPath = join(root, relPath);
	if (!existsSync(fullPath)) {
		return null;
	}
	return readFileSync(fullPath, "utf8");
}

function changesetTargetsPackage(
	root: string,
	relPath: string,
	packageName: string,
): boolean {
	const content = readChangesetContent(root, relPath);
	if (content === null) {
		return false;
	}
	return changesetContentTargetsPackage(content, packageName);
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
			changesetTargetsPackage(root, p, PUBLISHED_CLI_PACKAGE),
	);
}

function pendingTideviewChangeset(root: string): boolean {
	return listChangesetFiles(join(root, ".changeset")).some((file) => {
		const rel = file.startsWith(`${root}/`)
			? file.slice(root.length + 1)
			: file;
		return changesetTargetsPackage(root, rel, PUBLISHED_CLI_PACKAGE);
	});
}

function transitiveDependencyTouched(root: string, staged: string[]): boolean {
	const prefixes = tideviewWorkspaceDependencyPrefixes(root);
	return staged.some((p) => prefixes.some((prefix) => p.startsWith(prefix)));
}

/** Matches automated `chore(release): version packages` commits from Changesets. */
function stagedVersionPackagesCommit(staged: string[]): boolean {
	const hasCliChangelog = staged.includes("apps/cli/CHANGELOG.md");
	const hasCliPackage = staged.includes("apps/cli/package.json");
	const hasChangesetPath = staged.some(
		(p) =>
			p.startsWith(".changeset/") &&
			p.endsWith(".md") &&
			p !== ".changeset/README.md",
	);
	return hasCliChangelog && hasCliPackage && hasChangesetPath;
}

function stagedDeletedChangesetTargetsPackage(packageName: string): boolean {
	const diff = stagedDiff();
	if (!diff.includes("diff --git a/.changeset/")) {
		return false;
	}
	const blocks = diff.split(/^diff --git /mu).filter(Boolean);
	for (const block of blocks) {
		if (!block.includes("a/.changeset/") || !block.includes(".md")) {
			continue;
		}
		if (!block.includes("deleted file mode")) {
			continue;
		}
		if (block.includes(`"${packageName}":`)) {
			return true;
		}
	}
	return false;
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

	if (stagedVersionPackagesCommit(staged)) {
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

	const consumedTideviewChangeset = stagedDeletedChangesetTargetsPackage(
		PUBLISHED_CLI_PACKAGE,
	);
	if (
		requiresPublicChangeset &&
		!(
			hasNewTideviewChangeset ||
			existingPendingTideview ||
			consumedTideviewChangeset
		)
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
