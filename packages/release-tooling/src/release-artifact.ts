import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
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

import { validatePackManifest } from "./verify-pack.js";
import {
	resolveInstalledTideviewBin,
	runTarballWebSmoke,
} from "./web-smoke.js";

export const RELEASE_ARTIFACT_DIR = ".release-artifact";

export interface ReleaseArtifactManifest {
	tarballPath: string;
	sha256: string;
	packageName: string;
	version: string;
	createdAt: string;
}

export function sha256File(filePath: string): string {
	const data = readFileSync(filePath);
	return createHash("sha256").update(data).digest("hex");
}

export function writeReleaseArtifactManifest(
	root: string,
	manifest: ReleaseArtifactManifest,
): void {
	const dir = join(root, RELEASE_ARTIFACT_DIR);
	mkdirSync(dir, { recursive: true });
	writeFileSync(
		join(dir, "manifest.json"),
		`${JSON.stringify(manifest, null, "\t")}\n`,
		"utf8",
	);
}

export function readReleaseArtifactManifest(
	root: string,
): ReleaseArtifactManifest | null {
	const path = join(root, RELEASE_ARTIFACT_DIR, "manifest.json");
	if (!existsSync(path)) {
		return null;
	}
	try {
		return JSON.parse(readFileSync(path, "utf8")) as ReleaseArtifactManifest;
	} catch {
		return null;
	}
}

export function smokeInstallEnv(ignoreScripts: boolean): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = {
		PATH: process.env.PATH ?? "",
		HOME: process.env.HOME ?? "",
		// Installed CLI pulls React from npm; production avoids dev-only reconciler noise in PTY smokes.
		NODE_ENV: "production",
	};
	for (const [key, value] of Object.entries(process.env)) {
		if (key.startsWith("npm_config_")) {
			if (ignoreScripts && key.includes("ignore_scripts")) {
				env[key] = value;
			}
			continue;
		}
		if (key.toLowerCase().includes("pnpm")) {
			continue;
		}
		env[key] = value;
	}
	if (ignoreScripts) {
		env.npm_config_ignore_scripts = "true";
	} else {
		delete env.npm_config_ignore_scripts;
	}
	return env;
}

/** Build tideview and all workspace build dependencies (Turbo `^build` graph). */
export function buildTideviewRelease(root: string): void {
	const build = spawnSync(
		"pnpm",
		["exec", "turbo", "run", "build", "--filter=...tideview"],
		{
			cwd: root,
			stdio: "inherit",
		},
	);
	if (build.status !== 0) {
		throw new Error(
			`tideview release build failed (exit ${build.status ?? 1}).`,
		);
	}
	const brandDist = join(root, "packages", "brand", "dist", "index.js");
	if (!existsSync(brandDist)) {
		throw new Error(
			`Workspace dependency build incomplete: missing ${brandDist}`,
		);
	}
}

export function packTideview(
	root: string,
	channel: "stable" | "canary",
): ReleaseArtifactManifest {
	buildTideviewRelease(root);
	const cliDir = join(root, "apps", "cli");
	const prepare = spawnSync("node", ["scripts/prepare-publish.mjs"], {
		cwd: cliDir,
		stdio: "inherit",
	});
	if (prepare.status !== 0) {
		throw new Error(`prepare-publish failed (exit ${prepare.status ?? 1}).`);
	}
	const pack = spawnSync("npm", ["pack", "--pack-destination", root], {
		cwd: cliDir,
		stdio: "inherit",
	});
	spawnSync("node", ["scripts/restore-publish.mjs"], {
		cwd: cliDir,
		stdio: "inherit",
	});
	if (pack.status !== 0) {
		throw new Error(`npm pack failed (exit ${pack.status ?? 1}).`);
	}
	const pkg = JSON.parse(
		readFileSync(join(cliDir, "package.json"), "utf8"),
	) as { name: string; version: string };
	const tarball = join(root, `${pkg.name}-${pkg.version}.tgz`);
	const errors = validatePackManifest(root, { channel, tarballPath: tarball });
	if (errors.length > 0) {
		throw new Error(errors.join("\n"));
	}
	const manifest: ReleaseArtifactManifest = {
		tarballPath: tarball,
		sha256: sha256File(tarball),
		packageName: pkg.name,
		version: pkg.version,
		createdAt: new Date().toISOString(),
	};
	writeReleaseArtifactManifest(root, manifest);
	process.stdout.write(
		`Packed ${tarball}\nSHA-256: ${manifest.sha256}\nSize: ${readFileSync(tarball).length} bytes\n`,
	);
	return manifest;
}

export interface TarballSmokeOptions {
	tarballPath: string;
	ignoreScripts: boolean;
	ptyInteractive: boolean;
	webSmoke: boolean;
	expectedVersionPattern?: RegExp;
}

export async function runTarballInstallSmoke(
	options: TarballSmokeOptions,
): Promise<{
	versionStdout: string;
	ptySupported: boolean;
	ptyMessage?: string;
}> {
	const tempDir = mkdtempSync(join(tmpdir(), "tideview-smoke-"));
	try {
		spawnSync("npm", ["init", "-y"], { cwd: tempDir, stdio: "ignore" });
		const installArgs = options.ignoreScripts
			? ["install", "--ignore-scripts", options.tarballPath]
			: ["install", options.tarballPath];
		const install = spawnSync("npm", installArgs, {
			cwd: tempDir,
			stdio: "inherit",
			env: smokeInstallEnv(options.ignoreScripts),
		});
		if (install.status !== 0) {
			throw new Error(
				`npm install failed (${options.ignoreScripts ? "ignore-scripts" : "normal"}).`,
			);
		}
		const smokeEnv = smokeInstallEnv(options.ignoreScripts);
		const version = spawnSync("npx", ["tideview", "--version"], {
			cwd: tempDir,
			encoding: "utf8",
			env: smokeEnv,
		});
		const help = spawnSync("npx", ["tideview", "--help"], {
			cwd: tempDir,
			encoding: "utf8",
			env: smokeEnv,
		});
		if (version.status !== 0 || help.status !== 0) {
			throw new Error("CLI --version/--help failed after tarball install.");
		}
		if (
			options.expectedVersionPattern &&
			!options.expectedVersionPattern.test(version.stdout)
		) {
			throw new Error(
				`Version output did not match expected pattern: ${version.stdout.trim()}`,
			);
		}
		let ptySupported = false;
		let ptyMessage: string | undefined;
		if (options.ptyInteractive) {
			const ptyResult = runTuiPtySmoke(tempDir, smokeEnv);
			ptySupported = ptyResult.supported;
			ptyMessage = ptyResult.message;
			if (ptyResult.supported && !ptyResult.ok) {
				throw new Error(ptyResult.message ?? "PTY interactive smoke failed.");
			}
		}
		if (options.webSmoke) {
			const tideviewBin = resolveInstalledTideviewBin(tempDir);
			await runTarballWebSmoke({
				installDir: tempDir,
				tideviewBin,
				env: smokeEnv,
			});
		}
		return { versionStdout: version.stdout, ptySupported, ptyMessage };
	} finally {
		rmSync(tempDir, { recursive: true, force: true });
	}
}

export interface PtySmokeResult {
	supported: boolean;
	ok: boolean;
	message?: string;
}

/** PTY-based interactive smoke via script(1) on Linux/macOS. */
export function runTuiPtySmoke(
	installDir: string,
	env: NodeJS.ProcessEnv,
): PtySmokeResult {
	if (process.platform === "win32") {
		return {
			supported: false,
			ok: true,
			message:
				"PTY interactive smoke unsupported on Windows (use Linux/macOS CI).",
		};
	}
	const binDir = join(installDir, "node_modules", ".bin");
	const tideviewBin = join(binDir, "tideview");
	if (!existsSync(tideviewBin)) {
		return {
			supported: false,
			ok: false,
			message: "tideview bin missing after install.",
		};
	}
	return runScriptPtySmoke(tideviewBin, env);
}

function shellQuoteSingle(path: string): string {
	return `'${path.replace(/'/gu, "'\\''")}'`;
}

const ANSI_ESCAPE_PATTERN =
	// biome-ignore lint/suspicious/noControlCharactersInRegex: strip PTY ANSI sequences
	/\u001b\[[0-9;?]*[ -/]*[@-~]|\u001b\][^\u0007]*(?:\u0007|\u001b\\)/gu;

function stripAnsi(text: string): string {
	return text.replace(ANSI_ESCAPE_PATTERN, "");
}

function normalizePtyText(text: string): string {
	return stripAnsi(text).replace(/\r?\n/gu, "");
}

/** Whether captured PTY output includes the packaged welcome screen markers. */
export function ptyTranscriptShowsWelcome(transcript: string): boolean {
	const compact = normalizePtyText(transcript).replace(/\s/gu, "");
	return (
		compact.includes("Seewhatyou'rerunning") ||
		compact.includes("PressqorEsctoexit")
	);
}

/** GitHub Actions often yields empty `script(1)` transcripts; Python PTY is reliable on Linux CI. */
const LINUX_PTY_STARTUP_PY = `
import os, pty, select, signal, sys, time

bin = os.environ["TIDEVIEW_PTY_BIN"]
wait_s = float(os.environ["TIDEVIEW_PTY_WAIT_S"])

pid, fd = pty.fork()
if pid == 0:
    os.execvpe(bin, [os.path.basename(bin)], os.environ)
else:
    time.sleep(wait_s)
    try:
        os.kill(pid, signal.SIGINT)
    except ProcessLookupError:
        pass
    chunks = []
    deadline = time.time() + 3
    while time.time() < deadline:
        ready, _, _ = select.select([fd], [], [], 0.25)
        if not ready:
            continue
        try:
            part = os.read(fd, 8192)
        except OSError:
            break
        if not part:
            break
        chunks.append(part)
    try:
        os.waitpid(pid, 0)
    except ChildProcessError:
        pass
    sys.stdout.buffer.write(b"".join(chunks))
`;

function runPythonPtyStartup(
	bin: string,
	env: NodeJS.ProcessEnv,
	waitSeconds: number,
): { combined: string; status: number | null; spawnError?: Error } {
	const result = spawnSync("python3", ["-c", LINUX_PTY_STARTUP_PY], {
		encoding: "utf8",
		env: {
			...env,
			TERM: "xterm-color",
			TIDEVIEW_PTY_BIN: bin,
			TIDEVIEW_PTY_WAIT_S: String(waitSeconds),
		},
		timeout: (waitSeconds + 8) * 1000,
	});
	return {
		combined: `${result.stdout}\n${result.stderr}`,
		status: result.status,
		spawnError: result.error,
	};
}

function runScriptSession(
	command: string,
	env: NodeJS.ProcessEnv,
	timeoutMs: number,
): { combined: string; status: number | null; signal: NodeJS.Signals | null } {
	const transcriptPath = join(
		tmpdir(),
		`tideview-script-${process.pid}-${Date.now()}.log`,
	);
	try {
		const result = spawnSync("script", ["-q", "-c", command, transcriptPath], {
			encoding: "utf8",
			env: { ...env, TERM: "xterm-color" },
			timeout: timeoutMs,
		});
		const fromFile = existsSync(transcriptPath)
			? readFileSync(transcriptPath, "utf8")
			: "";
		const combined = `${fromFile}\n${result.stdout}\n${result.stderr}`;
		return { combined, status: result.status, signal: result.signal };
	} finally {
		rmSync(transcriptPath, { force: true });
	}
}

function runScriptPtySmoke(
	tideviewBin: string,
	env: NodeJS.ProcessEnv,
): PtySmokeResult {
	const quoted = shellQuoteSingle(tideviewBin);
	// tideview must be script's main process (not stdin from a pipe) so Ink gets a PTY.
	let startupCombined = runScriptSession(
		`timeout -s INT 7 ${quoted} || test $? -eq 124 -o $? -eq 130`,
		env,
		12_000,
	).combined;
	let usedPythonPtyFallback = false;
	let pythonExit: number | null = null;
	if (!normalizePtyText(startupCombined).trim()) {
		usedPythonPtyFallback = true;
		const python = runPythonPtyStartup(tideviewBin, env, 5);
		pythonExit = python.status;
		startupCombined = python.combined;
		if (python.spawnError) {
			return {
				supported: true,
				ok: false,
				message: `Python PTY capture failed to start: ${python.spawnError.message}`,
			};
		}
	}
	const normalized = normalizePtyText(startupCombined);
	if (!normalized.trim()) {
		return {
			supported: true,
			ok: false,
			message: usedPythonPtyFallback
				? `PTY startup produced no output after script and python3 pty (python exit ${pythonExit ?? "?"}).`
				: "PTY startup produced no output from script(1) session.",
		};
	}
	const taglineOk = ptyTranscriptShowsWelcome(startupCombined);
	const sigint = runScriptSession(
		`${quoted} & pid=$!; sleep 0.6; kill -INT $pid; wait $pid`,
		env,
		15_000,
	);
	const sigintOk = (sigint.status ?? 1) === 0 || sigint.signal === "SIGINT";
	const sttyAfter = spawnSync("stty", ["-a"], { encoding: "utf8", env });
	const terminalRestored =
		sttyAfter.status === 0 && !sttyAfter.stderr.includes("Inappropriate");
	if (!taglineOk) {
		const via = usedPythonPtyFallback ? "python3 pty" : "script(1)";
		return {
			supported: true,
			ok: false,
			message: `PTY startup missing tagline (via ${via}). Normalized: ${normalized.slice(0, 240)}`,
		};
	}
	return {
		supported: true,
		ok: taglineOk,
		message: `PTY startup OK; SIGINT ${sigintOk ? "OK" : "check logs"}; terminal restore ${terminalRestored ? "OK" : "check stty"}.`,
	};
}

export function assertDistTagSafeguard(
	channel: "stable" | "canary",
	version: string,
): void {
	const isPrerelease = version.includes("-");
	if (channel === "stable" && isPrerelease) {
		throw new Error(`Stable channel cannot use prerelease version ${version}.`);
	}
	if (channel === "canary" && !isPrerelease) {
		throw new Error(
			`Canary channel requires snapshot/prerelease version ${version}.`,
		);
	}
	if (channel === "canary" && !version.includes("canary")) {
		throw new Error(
			"Canary snapshot version should include a canary identifier.",
		);
	}
}
