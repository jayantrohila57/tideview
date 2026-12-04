import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface WorkspacePackageInfo {
	category: string;
	dir: string;
	name: string;
	packageName: string;
	version: string;
	private: boolean;
	pkg: Record<string, unknown>;
}

const CATEGORIES = ["apps", "modules", "packages", "plugins"] as const;

export function listWorkspacePackages(root: string): WorkspacePackageInfo[] {
	const found: WorkspacePackageInfo[] = [];
	for (const category of CATEGORIES) {
		const base = join(root, category);
		if (!existsSync(base)) {
			continue;
		}
		for (const entry of readdirSync(base, { withFileTypes: true })) {
			if (!entry.isDirectory()) {
				continue;
			}
			const dir = join(base, entry.name);
			const manifestPath = join(dir, "package.json");
			if (!existsSync(manifestPath)) {
				continue;
			}
			const pkg = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<
				string,
				unknown
			>;
			const packageName = String(pkg.name ?? entry.name);
			const version = String(pkg.version ?? "0.0.0");
			const isPrivate = Boolean(pkg.private);
			found.push({
				category,
				dir,
				name: entry.name,
				packageName,
				version,
				private: isPrivate,
				pkg,
			});
		}
	}
	return found;
}
