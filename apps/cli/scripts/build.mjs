#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(packageDir, "..", "..");

const outFile = join(packageDir, "dist", "main.js");
const webSource = join(repoRoot, "apps", "web", "dist");
const webTarget = join(packageDir, "dist", "web");

function ensureWebDist() {
	const indexHtml = join(webSource, "index.html");
	if (existsSync(indexHtml)) {
		return;
	}
	const webBuild = spawnSync(
		"pnpm",
		["--filter", "@tideview/web", "run", "build"],
		{
			cwd: repoRoot,
			stdio: "inherit",
		},
	);
	if (webBuild.status !== 0) {
		process.exit(webBuild.status ?? 1);
	}
	if (!existsSync(indexHtml)) {
		process.stderr.write(
			`Web build did not produce ${indexHtml}. Run pnpm exec turbo run build --filter=tideview.\n`,
		);
		process.exit(1);
	}
}

ensureWebDist();

mkdirSync(dirname(outFile), { recursive: true, mode: 0o755 });

const requireShim = join(packageDir, "scripts", "esbuild-require-shim.js");

await build({
	entryPoints: [join(packageDir, "src", "main.ts")],
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node20",
	outfile: outFile,
	sourcemap: true,
	inject: [requireShim],
	banner: {
		js: "#!/usr/bin/env node",
	},
	packages: "bundle",
	external: ["ink", "react", "react-dom", "fastify", "@fastify/static"],
	plugins: [
		{
			name: "stub-ink-devtools",
			setup(buildApi) {
				// biome-ignore lint/style/useUnicodeRegex: esbuild uses Go regexp (no /u flag)
				buildApi.onResolve({ filter: /^react-devtools-core$/ }, () => ({
					path: "react-devtools-core-stub",
					namespace: "ink-devtools-stub",
				}));
				buildApi.onLoad(
					// biome-ignore lint/style/useUnicodeRegex: esbuild uses Go regexp (no /u flag)
					{ filter: /.*/, namespace: "ink-devtools-stub" },
					() => ({
						contents: "export default undefined;",
						loader: "js",
					}),
				);
			},
		},
	],
});

const built = readFileSync(outFile, "utf8");
if (!built.startsWith("#!")) {
	writeFileSync(outFile, `#!/usr/bin/env node\n${built}`);
}

rmSync(webTarget, { recursive: true, force: true });
mkdirSync(webTarget, { recursive: true });
cpSync(webSource, webTarget, { recursive: true });

const publishManifest = JSON.parse(
	readFileSync(join(packageDir, "package.json"), "utf8"),
);
const runtimeDeps = {
	"@fastify/static": publishManifest.dependencies["@fastify/static"],
	fastify: publishManifest.dependencies.fastify,
	ink: publishManifest.dependencies.ink,
	react: publishManifest.dependencies.react,
};
writeFileSync(
	join(packageDir, "dist", "package.json"),
	`${JSON.stringify(
		{
			type: "module",
			dependencies: runtimeDeps,
		},
		null,
		2,
	)}\n`,
);
