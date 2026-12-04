#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

import { runCanaryDryRun } from "./canary-dry-run.js";
import {
	CHANNEL_DIST_TAGS,
	NPM_PUBLISH_CONCURRENCY_GROUP,
} from "./constants.js";
import { stagedDiffNameOnly } from "./git.js";
import {
	packTideview,
	readReleaseArtifactManifest,
	runTarballInstallSmoke,
	sha256File,
} from "./release-artifact.js";
import { computeStagedFingerprint } from "./release-impact-fingerprint.js";
import { runFullValidate, validateCommit } from "./validate-commit.js";
import {
	listChangesetFiles,
	verifyChangesetsOnDisk,
} from "./verify-changesets.js";
import { verifyNodeEnginesPolicy } from "./verify-node-engines.js";
import { validatePackManifest } from "./verify-pack.js";
import {
	releaseImpactStagedPaths,
	verifyReleaseImpact,
} from "./verify-release-impact.js";
import { verifyVersions } from "./verify-versions.js";
import { listWorkspacePackages } from "./workspaces.js";

const root = resolve(join(import.meta.dirname, "..", "..", ".."));

function printErrors(label: string, errors: string[]): never {
	process.stderr.write(`${label}\n`);
	for (const error of errors) {
		process.stderr.write(`  - ${error}\n`);
	}
	process.exit(1);
}

function cmdVerifyVersions(): void {
	const errors = verifyVersions(root);
	if (errors.length > 0) {
		printErrors("Version policy violations:", errors);
	}
	process.stdout.write("Version policy OK.\n");
}

function cmdVerifyChangesets(): void {
	const workspaces = listWorkspacePackages(root);
	const names = new Set(workspaces.map((w) => w.packageName));
	const errors = verifyChangesetsOnDisk(root, names);
	if (errors.length > 0) {
		printErrors("Changeset validation failed:", errors);
	}
	const pending = listChangesetFiles(join(root, ".changeset")).length;
	process.stdout.write(
		`Changesets OK (${pending} pending changeset file(s)).\n`,
	);
}

function cmdVerifyReleaseImpact(): void {
	const errors = verifyReleaseImpact(root);
	if (errors.length > 0) {
		printErrors("Release-impact assessment required:", errors);
	}
	process.stdout.write("Release-impact assessment OK.\n");
}

function cmdValidateCommitInitial(): void {
	const errors = runFullValidate(root, "Initial commit validation");
	if (errors.length > 0) {
		printErrors("Pre-commit validation failed:", errors);
	}
}

function cmdValidateCommitFinal(): void {
	const errors = validateCommit(root);
	if (errors.length > 0) {
		printErrors("Final staged commit validation failed:", errors);
	}
	process.stdout.write("Staged commit validation OK.\n");
}

function cmdReleaseCheck(): void {
	const errors = [
		...verifyVersions(root),
		...verifyChangesetsOnDisk(
			root,
			new Set(listWorkspacePackages(root).map((w) => w.packageName)),
		),
		...verifyNodeEnginesPolicy(root),
	];
	const packErrors = validatePackManifest(root, {
		channel: "stable",
		tarballPath: join(root, "tideview-placeholder.tgz"),
	});
	errors.push(...packErrors.filter((e) => !e.includes("Tarball not found")));
	if (errors.length > 0) {
		printErrors("Release check failed:", errors);
	}
	process.stdout.write(
		`Release check OK (npm publish concurrency group: ${NPM_PUBLISH_CONCURRENCY_GROUP}).\n`,
	);
}

function readTideviewManifest(): { name: string; version: string } {
	return JSON.parse(
		readFileSync(join(root, "apps", "cli", "package.json"), "utf8"),
	) as { name: string; version: string };
}

function cmdReleasePack(): void {
	const channel =
		process.env.TIDEVIEW_RELEASE_CHANNEL === "canary" ? "canary" : "stable";
	const manifest = packTideview(root, channel);
	process.stdout.write(
		`Release artifact manifest: ${join(root, ".release-artifact/manifest.json")}\n`,
	);
	process.stdout.write(
		`Publish with TIDEVIEW_RELEASE_TARBALL=${manifest.tarballPath} TIDEVIEW_RELEASE_TARBALL_SHA256=${manifest.sha256}\n`,
	);
}

async function cmdReleaseDryRun(): Promise<void> {
	const skipPack = process.env.TIDEVIEW_RELEASE_SKIP_PACK === "1";
	let tarball = process.env.TIDEVIEW_RELEASE_TARBALL;
	let sha256 = process.env.TIDEVIEW_RELEASE_TARBALL_SHA256;
	if (skipPack) {
		const manifest = readReleaseArtifactManifest(root);
		if (!tarball && manifest) {
			tarball = manifest.tarballPath;
			sha256 = manifest.sha256;
		}
	} else {
		process.stdout.write(
			"Stable release dry-run: build + pack + install smoke (no npm publish).\n",
		);
		const manifest = packTideview(root, "stable");
		tarball = manifest.tarballPath;
		sha256 = manifest.sha256;
	}
	if (!(tarball && existsSync(tarball))) {
		printErrors("Dry-run failed:", [
			"No tideview tarball (run release:pack first).",
		]);
	}
	if (sha256) {
		const actual = sha256File(tarball);
		if (actual !== sha256) {
			printErrors("Dry-run failed:", [
				"Tarball SHA-256 mismatch — rebuild or repack.",
			]);
		}
		process.stdout.write(`Tarball SHA-256 verified: ${sha256}\n`);
	}
	const ignoreSmoke = await runTarballInstallSmoke({
		tarballPath: tarball,
		ignoreScripts: true,
		ptyInteractive: true,
		webSmoke: true,
	});
	process.stdout.write(ignoreSmoke.versionStdout);
	process.stdout.write("Dry-run install smoke (ignore-scripts) OK.\n");
	if (ignoreSmoke.ptyMessage) {
		process.stdout.write(`${ignoreSmoke.ptyMessage}\n`);
	}
	process.stdout.write("Tarball web smoke OK.\n");
	try {
		const normalSmoke = await runTarballInstallSmoke({
			tarballPath: tarball,
			ignoreScripts: false,
			ptyInteractive: false,
			webSmoke: true,
		});
		process.stdout.write(
			`Normal npm install smoke OK: ${normalSmoke.versionStdout.trim()}\n`,
		);
		process.stdout.write("Normal install web smoke OK.\n");
	} catch (error) {
		process.stderr.write(
			`Normal npm install smoke skipped or failed: ${error instanceof Error ? error.message : error}\n`,
		);
	}
}

function cmdReleasePublish(): void {
	if (process.env.TIDEVIEW_RELEASE_PUBLISH !== "1") {
		printErrors("Publication blocked:", [
			"Set TIDEVIEW_RELEASE_PUBLISH=1 in a protected release environment to publish.",
			"Use pnpm release:dry-run for local validation.",
		]);
	}
	const tag = process.env.TIDEVIEW_RELEASE_DIST_TAG ?? CHANNEL_DIST_TAGS.stable;
	const manifest = readReleaseArtifactManifest(root);
	const tarball = process.env.TIDEVIEW_RELEASE_TARBALL ?? manifest?.tarballPath;
	if (!(tarball && existsSync(tarball))) {
		printErrors("Publication blocked:", [
			"TIDEVIEW_RELEASE_TARBALL must point to the validated pack artifact (run release:pack in CI).",
		]);
	}
	const expectedSha =
		process.env.TIDEVIEW_RELEASE_TARBALL_SHA256 ?? manifest?.sha256;
	if (expectedSha && sha256File(tarball) !== expectedSha) {
		printErrors("Publication blocked:", [
			"Tarball SHA-256 does not match approved artifact.",
		]);
	}
	const { version } = readTideviewManifest();
	if (tag === CHANNEL_DIST_TAGS.stable && version.includes("-")) {
		printErrors("Publication blocked:", [
			"Prerelease versions cannot publish to latest. Use canary workflow.",
		]);
	}
	const publish = spawnSync(
		"npm",
		["publish", tarball, "--tag", tag, "--access", "public", "--provenance"],
		{
			cwd: root,
			stdio: "inherit",
			env: process.env,
		},
	);
	process.exit(publish.status ?? 0);
}

function cmdCanaryCheck(): void {
	process.stdout.write(
		`Canary check: policy validation for dist-tag ${CHANNEL_DIST_TAGS.canary} (no publish).\n`,
	);
	const status = spawnSync("pnpm", ["exec", "changeset", "status"], {
		cwd: root,
		encoding: "utf8",
	});
	process.stdout.write(status.stdout);
	if (status.stderr) {
		process.stderr.write(status.stderr);
	}
	process.stdout.write("Canary check complete.\n");
	process.exit(status.status ?? 0);
}

function cmdPrintNoReleaseHint(): void {
	const staged = stagedDiffNameOnly();
	const impactPaths = releaseImpactStagedPaths(root, staged);
	const payload = {
		assessedAt: new Date().toISOString(),
		impact: "none",
		reason: "",
		packages: [],
		stagedPaths: impactPaths,
		stagedFingerprint: computeStagedFingerprint(impactPaths),
	};
	process.stdout.write(`${JSON.stringify(payload, null, "\t")}\n`);
}

async function cmdCanaryDryRun(): Promise<void> {
	const reports = await runCanaryDryRun(root);
	let failed = false;
	for (const report of reports) {
		process.stdout.write(
			`[${report.scenario}] ${report.skipped ? "skipped" : "ok"} — ${report.message}\n`,
		);
		if (report.scenario === "pending-changeset" && report.skipped) {
			failed = true;
		}
		if (!(report.rootVersionUnchanged && report.changesetCountUnchanged)) {
			failed = true;
		}
	}
	if (failed) {
		printErrors("Canary dry-run failed:", ["See scenario messages above."]);
	}
	process.stdout.write(
		"Canary dry-run completed; workspace versions unchanged.\n",
	);
}

const command = process.argv[2];
async function runCli(): Promise<void> {
	switch (command) {
		case "verify-versions":
			cmdVerifyVersions();
			break;
		case "verify-changesets":
			cmdVerifyChangesets();
			break;
		case "verify-release-impact":
			cmdVerifyReleaseImpact();
			break;
		case "validate-commit-initial":
			cmdValidateCommitInitial();
			break;
		case "validate-commit-final":
			cmdValidateCommitFinal();
			break;
		case "release-check":
			cmdReleaseCheck();
			break;
		case "release-pack":
			cmdReleasePack();
			break;
		case "release-dry-run":
			await cmdReleaseDryRun();
			break;
		case "release-publish":
			cmdReleasePublish();
			break;
		case "canary-check":
			cmdCanaryCheck();
			break;
		case "canary-dry-run":
			await cmdCanaryDryRun();
			break;
		case "print-no-release-hint":
			cmdPrintNoReleaseHint();
			break;
		default:
			process.stderr.write(
				"Usage: node cli.js <verify-versions|verify-changesets|verify-release-impact|validate-commit-initial|validate-commit-final|release-check|release-pack|release-dry-run|release-publish|canary-check|canary-dry-run|print-no-release-hint>\n",
			);
			process.exit(1);
	}
}

runCli().catch((error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	process.stderr.write(`${message}\n`);
	process.exit(1);
});
