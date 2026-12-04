import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(packageRoot, "..", "..");
const markerPublic = join(
	repoRoot,
	"apps",
	"web",
	"public",
	"__tideview-embed-regression.txt",
);
const markerBundled = join(
	packageRoot,
	"dist",
	"web",
	"__tideview-embed-regression.txt",
);
const bundledIndex = join(packageRoot, "dist", "web", "index.html");

it("invalidates tideview build output when web public assets change", {
	timeout: 300_000,
}, () => {
	const hadMarker = existsSync(markerPublic);
	const priorContents = hadMarker ? readFileSync(markerPublic, "utf8") : null;
	try {
		writeFileSync(markerPublic, "embed-v1\n", "utf8");
		const buildV1 = spawnSync(
			"pnpm",
			["exec", "turbo", "run", "build", "--filter=tideview"],
			{ cwd: repoRoot, stdio: "pipe", encoding: "utf8" },
		);
		assert.equal(
			buildV1.status,
			0,
			`turbo build failed:\n${buildV1.stderr}\n${buildV1.stdout}`,
		);
		assert.ok(existsSync(markerBundled));
		assert.equal(readFileSync(markerBundled, "utf8").trim(), "embed-v1");

		writeFileSync(markerPublic, "embed-v2\n", "utf8");
		const buildV2 = spawnSync(
			"pnpm",
			["exec", "turbo", "run", "build", "--filter=tideview"],
			{ cwd: repoRoot, stdio: "pipe", encoding: "utf8" },
		);
		assert.equal(
			buildV2.status,
			0,
			`turbo build failed:\n${buildV2.stderr}\n${buildV2.stdout}`,
		);
		assert.equal(readFileSync(markerBundled, "utf8").trim(), "embed-v2");
		assert.match(readFileSync(bundledIndex, "utf8"), /<!doctype html>/iu);
	} finally {
		if (priorContents !== null) {
			writeFileSync(markerPublic, priorContents, "utf8");
		} else if (existsSync(markerPublic)) {
			unlinkSync(markerPublic);
		}
	}
});
