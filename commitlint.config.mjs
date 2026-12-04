/** @type {import("@commitlint/types").UserConfig} */
export default {
	extends: ["@commitlint/config-conventional"],
	rules: {
		"type-enum": [
			2,
			"always",
			[
				"feat",
				"fix",
				"perf",
				"refactor",
				"docs",
				"test",
				"build",
				"ci",
				"chore",
				"style",
				"revert",
			],
		],
		"header-max-length": [2, "always", 100],
		"subject-empty": [2, "never"],
		"type-empty": [2, "never"],
	},
};
