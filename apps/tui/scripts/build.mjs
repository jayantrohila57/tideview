#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(packageDir, "dist", "main.js");

mkdirSync(dirname(outFile), { recursive: true, mode: 0o755 });

await esbuild.build({
	entryPoints: [join(packageDir, "src", "main.tsx")],
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node20",
	outfile: outFile,
	sourcemap: true,
	external: ["react", "react/jsx-runtime", "react/jsx-dev-runtime", "ink"],
	banner: {
		js: "#!/usr/bin/env node",
	},
});

const built = readFileSync(outFile, "utf8");
if (!built.startsWith("#!")) {
	writeFileSync(outFile, `#!/usr/bin/env node\n${built}`);
}
