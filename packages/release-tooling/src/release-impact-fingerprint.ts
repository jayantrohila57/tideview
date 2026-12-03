import { createHash } from "node:crypto";

/** Deterministic fingerprint for staged release-impact paths (prevents no-release reuse). */
export function computeStagedFingerprint(paths: readonly string[]): string {
	const normalized = [...paths].sort((a, b) => a.localeCompare(b));
	return createHash("sha256")
		.update(normalized.join("\n"), "utf8")
		.digest("hex");
}
