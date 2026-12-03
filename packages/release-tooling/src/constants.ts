/** Public CLI package name on npm. */
export const PUBLISHED_CLI_PACKAGE = "tideview";

/** npm packages allowed to be published (stable / canary). */
export const PUBLISHABLE_PACKAGES = new Set([PUBLISHED_CLI_PACKAGE]);

/** Shared GitHub Actions concurrency group for all tideview npm publications. */
export const NPM_PUBLISH_CONCURRENCY_GROUP = "npm-publish-tideview";

/** Stable dist-tags permitted per channel policy. */
export const CHANNEL_DIST_TAGS = {
	stable: "latest",
	canary: "canary",
	alpha: "alpha",
	beta: "beta",
	rc: "next",
} as const;

export const NO_RELEASE_ASSESSMENT_PATH = ".release-impact/no-release.json";

/**
 * Paths that require a Changeset or updated no-release assessment when
 * changed (excluding docs-only subtrees).
 */
export const RELEASE_IMPACT_PATH_PREFIXES = [
	"apps/tui/",
	"apps/web/",
	"packages/brand/",
	"packages/architecture-validator/",
	"biome.json",
	"pnpm-lock.yaml",
] as const;

export const DOCS_ONLY_PREFIXES = [
	"docs/",
	"modules/",
	"plugins/",
	".github/",
	"README.md",
	"ARCHITECTURE.md",
	"CONTRIBUTING.md",
	"AGENTS.md",
	"SECURITY.md",
] as const;
