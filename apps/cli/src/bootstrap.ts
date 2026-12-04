import type { TideviewCore } from "@tideview/contracts";
import { createTideviewCore } from "@tideview/module-runtime";
import { PluginRegistry } from "@tideview/plugin-registry";

export function createDefaultPluginRegistry(): PluginRegistry {
	return new PluginRegistry();
}

export function createDefaultTideviewCore(): TideviewCore {
	return createTideviewCore(createDefaultPluginRegistry());
}
