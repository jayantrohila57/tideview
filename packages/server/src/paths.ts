import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function resolveWebRoot(): string {
	const here = dirname(fileURLToPath(import.meta.url));
	const candidates = [
		join(here, "web"),
		join(here, "..", "web"),
		join(here, "..", "..", "web"),
	];
	for (const candidate of candidates) {
		if (existsSync(join(candidate, "index.html"))) {
			return candidate;
		}
	}
	throw new Error(
		"Web assets not found. Build the web app and bundle assets into the CLI distribution.",
	);
}
