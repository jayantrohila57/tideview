import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Tideview-supported Node.js lines (aligned with CI matrix and Node release schedule). */
export const SUPPORTED_NODE_MAJOR_LINES = [20, 22] as const;

/** Minimum patch for the Node 20 LTS line used in engines. */
export const NODE20_MINIMUM_PATCH = 11;

const NODE_MAJOR_PATTERN = />=\s*(\d+)\.(\d+)/u;

export function verifyNodeEnginesPolicy(root: string): string[] {
	const errors: string[] = [];
	const cliPath = join(root, "apps", "cli", "package.json");
	if (!existsSync(cliPath)) {
		return ["apps/cli/package.json missing."];
	}
	const pkg = JSON.parse(readFileSync(cliPath, "utf8")) as Record<
		string,
		unknown
	>;
	const engines = pkg.engines as Record<string, string> | undefined;
	const nodeEngine = engines?.node;
	if (!nodeEngine) {
		errors.push("tideview must declare engines.node.");
		return errors;
	}
	const match = NODE_MAJOR_PATTERN.exec(nodeEngine);
	if (!(match?.[1] && match[2])) {
		errors.push(`Unrecognized engines.node: ${nodeEngine}`);
		return errors;
	}
	const major = Number(match[1]);
	const minor = Number(match[2]);
	if (major === 20 && minor < NODE20_MINIMUM_PATCH) {
		errors.push(
			`engines.node must be >=20.${NODE20_MINIMUM_PATCH} (Active LTS policy).`,
		);
	}
	if (!SUPPORTED_NODE_MAJOR_LINES.includes(major as 20 | 22)) {
		errors.push(
			`engines.node major ${major} is outside supported CI matrix [${SUPPORTED_NODE_MAJOR_LINES.join(", ")}].`,
		);
	}
	const rootPkg = JSON.parse(
		readFileSync(join(root, "package.json"), "utf8"),
	) as {
		engines?: { node?: string };
	};
	if (rootPkg.engines?.node !== nodeEngine) {
		errors.push("Root and tideview engines.node should match.");
	}
	return errors;
}
