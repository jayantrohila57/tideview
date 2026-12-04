import type { TideviewCore } from "@tideview/contracts";
import type { PluginRegistry } from "@tideview/plugin-registry";

export function createTideviewCore(registry: PluginRegistry): TideviewCore {
	return {
		get pluginCount() {
			return registry.list().length;
		},
		initialize: () => registry.initializeAll(),
		dispose: () => registry.disposeAll(),
	};
}
