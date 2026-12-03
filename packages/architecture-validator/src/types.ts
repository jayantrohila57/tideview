export type WorkspaceCategory = "apps" | "modules" | "packages" | "plugins";

export type WorkspacePackage = {
	category: WorkspaceCategory;
	dir: string;
	name: string;
	packageName: string;
	pkg: Record<string, unknown>;
};

export type ImportRef = {
	file: string;
	specifier: string;
	kind: "import" | "export" | "dynamic" | "require";
	line: number;
};
