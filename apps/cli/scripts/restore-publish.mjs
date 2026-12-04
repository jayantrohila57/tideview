#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(packageDir, "package.json");
const backupPath = join(packageDir, ".package.dev.json");

writeFileSync(manifestPath, readFileSync(backupPath, "utf8"));
process.stdout.write(
	"Restored apps/cli package.json for workspace development.\n",
);
