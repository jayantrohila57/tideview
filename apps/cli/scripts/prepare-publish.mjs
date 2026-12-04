#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(packageDir, "package.json");
const backupPath = join(packageDir, ".package.dev.json");
writeFileSync(backupPath, readFileSync(manifestPath, "utf8"));
const pkg = JSON.parse(readFileSync(manifestPath, "utf8"));

const publishDependencies = {
	"@fastify/static": pkg.dependencies["@fastify/static"],
	fastify: pkg.dependencies.fastify,
	ink: pkg.dependencies.ink,
	react: pkg.dependencies.react,
};

const stripped = { ...pkg, dependencies: publishDependencies };
for (const field of [
	"devDependencies",
	"optionalDependencies",
	"peerDependencies",
]) {
	delete stripped[field];
}

writeFileSync(manifestPath, `${JSON.stringify(stripped, null, "\t")}\n`);
process.stdout.write("Prepared apps/cli package.json for npm publish.\n");
