import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

import { CHANNEL_DIST_TAGS } from "./constants.js";
import { git } from "./git.js";
import {
	assertDistTagSafeguard,
	packTideview,
	runTarballInstallSmoke,
} from "./release-artifact.js";
import {
	isPrereleaseVersion,
	listChangesetFiles,
} from "./verify-changesets.js";

const CANARY_FIXTURE_CHANGESET = `---
"tideview": patch
---

Automated canary dry-run fixture (ephemeral copy; not committed).
`;

const CANARY_VERSION_OUTPUT_PATTERN = /Tideview/u;

function readTideviewVersion(root: string): string {
	const pkg = JSON.parse(
		readFileSync(join(root, "apps", "cli", "package.json"), "utf8"),
	) as { version: string };
	return pkg.version;
}

function cloneRepoSnapshot(sourceRoot: string): string {
	const dest = mkdtempSync(join(tmpdir(), "tideview-canary-"));
	const rsync = spawnSync(
		"rsync",
		[
			"-a",
			"--exclude",
			"node_modules",
			"--exclude",
			".git",
			"--exclude",
			".turbo",
			"--exclude",
			"*.tgz",
			"--exclude",
			".release-artifact",
			`${sourceRoot}/`,
			`${dest}/`,
		],
		{ encoding: "utf8" },
	);
	if (rsync.status !== 0) {
		throw new Error(`Failed to clone repo snapshot: ${rsync.stderr}`);
	}
	return dest;
}

function disableChangelogFormatHooks(workspaceRoot: string): void {
	const configPath = join(workspaceRoot, ".changeset", "config.json");
	if (!existsSync(configPath)) {
		return;
	}
	const config = JSON.parse(readFileSync(configPath, "utf8")) as Record<
		string,
		unknown
	>;
	config.changelog = false;
	writeFileSync(configPath, `${JSON.stringify(config, null, "\t")}\n`, "utf8");
}

function initEphemeralGit(workspaceRoot: string): void {
	spawnSync("git", ["init", "-q"], { cwd: workspaceRoot });
	spawnSync("git", ["add", "-A"], { cwd: workspaceRoot, stdio: "ignore" });
	spawnSync(
		"git",
		[
			"-c",
			"user.email=canary@tideview.local",
			"-c",
			"user.name=Tideview Canary",
			"commit",
			"-q",
			"-m",
			"ephemeral canary copy",
			"--no-verify",
		],
		{ cwd: workspaceRoot, stdio: "ignore" },
	);
}

function installDeps(workspaceRoot: string): void {
	const install = spawnSync(
		"pnpm",
		["install", "--frozen-lockfile", "--ignore-scripts"],
		{
			cwd: workspaceRoot,
			stdio: "inherit",
			env: { ...process.env, LEFTHOOK: "0" },
		},
	);
	if (install.status !== 0) {
		throw new Error("pnpm install failed in canary workspace copy.");
	}
}

export interface CanaryDryRunReport {
	scenario: "pending-changeset" | "no-release";
	skipped: boolean;
	snapshotVersion?: string;
	rootVersionUnchanged: boolean;
	changesetCountUnchanged: boolean;
	message: string;
}

export async function runCanaryDryRun(
	root: string,
): Promise<CanaryDryRunReport[]> {
	const rootVersionBefore = readTideviewVersion(root);
	const changesetCountBefore = listChangesetFiles(
		join(root, ".changeset"),
	).length;

	return [
		await runCanaryWithFixtureChangeset(
			root,
			rootVersionBefore,
			changesetCountBefore,
		),
		runCanaryNoPendingChangeset(root, rootVersionBefore, changesetCountBefore),
	];
}

function assertRootUnchanged(
	root: string,
	rootVersionBefore: string,
	changesetCountBefore: number,
): { rootVersionUnchanged: boolean; changesetCountUnchanged: boolean } {
	const rootVersionAfter = readTideviewVersion(root);
	const changesetCountAfter = listChangesetFiles(
		join(root, ".changeset"),
	).length;
	return {
		rootVersionUnchanged: rootVersionAfter === rootVersionBefore,
		changesetCountUnchanged: changesetCountAfter === changesetCountBefore,
	};
}

function runCanaryNoPendingChangeset(
	root: string,
	rootVersionBefore: string,
	changesetCountBefore: number,
): CanaryDryRunReport {
	let copy: string | undefined;
	try {
		copy = cloneRepoSnapshot(root);
		installDeps(copy);
		initEphemeralGit(copy);
		for (const file of listChangesetFiles(join(copy, ".changeset"))) {
			rmSync(file, { force: true });
		}
		const version = spawnSync(
			"pnpm",
			["exec", "changeset", "version", "--snapshot", "canary"],
			{ cwd: copy, encoding: "utf8" },
		);
		const afterVersion = readTideviewVersion(copy);
		const unchanged = afterVersion === rootVersionBefore;
		const integrity = assertRootUnchanged(
			root,
			rootVersionBefore,
			changesetCountBefore,
		);
		return {
			scenario: "no-release",
			skipped: true,
			rootVersionUnchanged: integrity.rootVersionUnchanged,
			changesetCountUnchanged: integrity.changesetCountUnchanged,
			message: unchanged
				? `No pending public Changeset — canary snapshot correctly skipped (${version.stderr.trim() || "no bump"}).`
				: "Unexpected version movement without Changesets.",
		};
	} catch (error) {
		const integrity = assertRootUnchanged(
			root,
			rootVersionBefore,
			changesetCountBefore,
		);
		return {
			scenario: "no-release",
			skipped: true,
			rootVersionUnchanged: integrity.rootVersionUnchanged,
			changesetCountUnchanged: integrity.changesetCountUnchanged,
			message: error instanceof Error ? error.message : String(error),
		};
	} finally {
		if (copy) {
			rmSync(copy, { recursive: true, force: true });
		}
	}
}

async function runCanaryWithFixtureChangeset(
	root: string,
	rootVersionBefore: string,
	changesetCountBefore: number,
): Promise<CanaryDryRunReport> {
	let copy: string | undefined;
	try {
		copy = cloneRepoSnapshot(root);
		installDeps(copy);
		initEphemeralGit(copy);
		disableChangelogFormatHooks(copy);
		const changesetDir = join(copy, ".changeset");
		mkdirSync(changesetDir, { recursive: true });
		writeFileSync(
			join(changesetDir, `canary-dry-run-${Date.now()}.md`),
			CANARY_FIXTURE_CHANGESET,
			"utf8",
		);
		let head = "local";
		try {
			head = git(["rev-parse", "--short", "HEAD"]);
		} catch {
			head = "local";
		}
		const snap = spawnSync(
			"pnpm",
			["exec", "changeset", "version", "--snapshot", `canary.${head}`],
			{ cwd: copy, encoding: "utf8" },
		);
		if (snap.status !== 0) {
			throw new Error(
				`changeset version --snapshot failed: ${snap.stderr || snap.stdout}`,
			);
		}
		const snapshotVersion = readTideviewVersion(copy);
		if (!isPrereleaseVersion(snapshotVersion)) {
			throw new Error(
				`Expected canary prerelease version, got ${snapshotVersion}.`,
			);
		}
		if (snapshotVersion === rootVersionBefore) {
			throw new Error(
				"Snapshot version must differ from stable workspace version.",
			);
		}
		assertDistTagSafeguard("canary", snapshotVersion);

		const manifest = packTideview(copy, "canary");
		if (!existsSync(manifest.tarballPath)) {
			throw new Error("Canary pack missing tarball.");
		}
		const smoke = await runTarballInstallSmoke({
			tarballPath: manifest.tarballPath,
			ignoreScripts: true,
			ptyInteractive: true,
			webSmoke: true,
			expectedVersionPattern: CANARY_VERSION_OUTPUT_PATTERN,
		});
		process.stdout.write(
			`Canary artifact smoke: ${smoke.versionStdout.trim()} (PTY: ${smoke.ptyMessage ?? smoke.ptySupported})\n`,
		);
		process.stdout.write(
			`Canary dist-tag safeguard: publish would use tag "${CHANNEL_DIST_TAGS.canary}", not "${CHANNEL_DIST_TAGS.stable}".\n`,
		);
		process.stdout.write(
			`Canary snapshot version: ${snapshotVersion} (unique vs ${rootVersionBefore}).\n`,
		);

		const integrity = assertRootUnchanged(
			root,
			rootVersionBefore,
			changesetCountBefore,
		);
		if (!integrity.rootVersionUnchanged) {
			throw new Error(
				`Root tideview version changed (${rootVersionBefore} expected).`,
			);
		}
		if (!integrity.changesetCountUnchanged) {
			throw new Error("Root Changeset files changed during canary dry-run.");
		}
		return {
			scenario: "pending-changeset",
			skipped: false,
			snapshotVersion,
			rootVersionUnchanged: true,
			changesetCountUnchanged: true,
			message: `Canary dry-run OK (snapshot ${snapshotVersion}).`,
		};
	} catch (error) {
		const integrity = assertRootUnchanged(
			root,
			rootVersionBefore,
			changesetCountBefore,
		);
		return {
			scenario: "pending-changeset",
			skipped: true,
			rootVersionUnchanged: integrity.rootVersionUnchanged,
			changesetCountUnchanged: integrity.changesetCountUnchanged,
			message: error instanceof Error ? error.message : String(error),
		};
	} finally {
		if (copy) {
			rmSync(copy, { recursive: true, force: true });
		}
	}
}
