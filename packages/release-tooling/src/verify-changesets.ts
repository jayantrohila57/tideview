import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import semverValid from "semver/functions/valid.js";

const CHANGESET_FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/u;
const PACKAGE_LINE_PATTERN = /^"([^"]+)":\s*(patch|minor|major)\s*$/u;

export interface ChangesetFileIssue {
	file: string;
	message: string;
}

export function listChangesetFiles(changesetDir: string): string[] {
	if (!existsSync(changesetDir)) {
		return [];
	}
	return readdirSync(changesetDir)
		.filter((name) => name.endsWith(".md") && name !== "README.md")
		.map((name) => join(changesetDir, name));
}

export function validateChangesetFile(
	filePath: string,
	knownPackages: Set<string>,
): ChangesetFileIssue[] {
	const issues: ChangesetFileIssue[] = [];
	const source = readFileSync(filePath, "utf8");
	const match = CHANGESET_FRONTMATTER.exec(source);
	if (!match) {
		issues.push({
			file: filePath,
			message: "Invalid changeset frontmatter (expected --- blocks).",
		});
		return issues;
	}
	const frontmatter = match[1];
	const body = match[2];
	if (!frontmatter || body === undefined) {
		issues.push({
			file: filePath,
			message: "Incomplete changeset frontmatter.",
		});
		return issues;
	}
	if (!body.trim()) {
		issues.push({ file: filePath, message: "Empty changeset description." });
	}
	for (const line of frontmatter.split("\n")) {
		const trimmed = line.trim();
		if (!trimmed) {
			continue;
		}
		const packageMatch = PACKAGE_LINE_PATTERN.exec(trimmed);
		if (!packageMatch) {
			issues.push({
				file: filePath,
				message: `Malformed package bump line: ${trimmed}`,
			});
			continue;
		}
		const pkg = packageMatch[1];
		const bump = packageMatch[2];
		if (!(pkg && bump)) {
			continue;
		}
		if (!knownPackages.has(pkg)) {
			issues.push({
				file: filePath,
				message: `Unknown package "${pkg}" in changeset.`,
			});
		}
		if (!["patch", "minor", "major"].includes(bump)) {
			issues.push({
				file: filePath,
				message: `Invalid bump type "${bump}" for ${pkg}.`,
			});
		}
	}
	return issues;
}

export function verifyChangesetsOnDisk(
	root: string,
	knownPackages: Set<string>,
): string[] {
	const configPath = join(root, ".changeset", "config.json");
	if (!existsSync(configPath)) {
		return ["Missing .changeset/config.json."];
	}
	try {
		JSON.parse(readFileSync(configPath, "utf8")) as Record<string, unknown>;
	} catch {
		return ["Invalid JSON in .changeset/config.json."];
	}

	const errors: string[] = [];
	for (const file of listChangesetFiles(join(root, ".changeset"))) {
		for (const issue of validateChangesetFile(file, knownPackages)) {
			errors.push(`${issue.file}: ${issue.message}`);
		}
	}
	return errors;
}

export function isPrereleaseVersion(version: string): boolean {
	const v = semverValid(version);
	if (!v) {
		return false;
	}
	return v.includes("-");
}
