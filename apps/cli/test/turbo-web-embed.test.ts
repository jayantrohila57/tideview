import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test as it } from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(packageRoot, "..", "..");
const webIndex = join(repoRoot, "apps", "web", "index.html");
const bundledIndex = join(packageRoot, "dist", "web", "index.html");

const EMBED_MARKER = /<!-- tideview-embed-regression:[^>]+ -->/u;

function turboBuildTideview(): void {
	const result = spawnSync(
		"pnpm",
		["exec", "turbo", "run", "build", "--filter=tideview"],
		{
			cwd: repoRoot,
			stdio: "pipe",
			encoding: "utf8",
			shell: process.platform === "win32",
		},
	);
	if (result.status !== 0) {
		throw new Error(`turbo build failed:\n${result.stderr}\n${result.stdout}`);
	}
}

function withEmbedMarker(value: string, source: string): string {
	const marker = `<!-- tideview-embed-regression:${value} -->`;
	if (EMBED_MARKER.test(source)) {
		return source.replace(EMBED_MARKER, marker);
	}
	return source.replace("</head>", `\t\t${marker}\n\t</head>`);
}

it("refreshes embedded web when tracked web sources change (Turbo graph)", {
	timeout: 300_000,
}, () => {
	const originalIndex = readFileSync(webIndex, "utf8");
	try {
		writeFileSync(webIndex, withEmbedMarker("embed-v1", originalIndex), "utf8");
		turboBuildTideview();
		assert.match(
			readFileSync(bundledIndex, "utf8"),
			/<!-- tideview-embed-regression:embed-v1 -->/u,
		);

		writeFileSync(webIndex, withEmbedMarker("embed-v2", originalIndex), "utf8");
		turboBuildTideview();
		assert.match(
			readFileSync(bundledIndex, "utf8"),
			/<!-- tideview-embed-regression:embed-v2 -->/u,
		);
		assert.doesNotMatch(
			readFileSync(bundledIndex, "utf8"),
			/<!-- tideview-embed-regression:embed-v1 -->/u,
		);
	} finally {
		writeFileSync(webIndex, originalIndex, "utf8");
	}
});
