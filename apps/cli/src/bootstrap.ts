import type { TideviewCore } from "@tideview/contracts";
import { createTideviewCore } from "@tideview/module-platform-discovery";
import { createDockerPlugin } from "@tideview/plugin-docker";
import { createPodmanPlugin } from "@tideview/plugin-podman";
import { PluginRegistry } from "@tideview/plugin-registry";

export function createDefaultPluginRegistry(): PluginRegistry {
	const registry = new PluginRegistry();
	registry.register(createDockerPlugin());
	registry.register(createPodmanPlugin());
	return registry;
}

export function createDefaultTideviewCore(): TideviewCore {
	return createTideviewCore(createDefaultPluginRegistry());
}
