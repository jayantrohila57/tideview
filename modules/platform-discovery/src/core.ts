import type { TideviewCore } from "@tideview/contracts";
import type { PluginRegistry } from "@tideview/plugin-registry";

import {
	runPlatformDiscovery,
	selectDefaultPlatformIndex,
} from "./discover.js";

export function createTideviewCore(registry: PluginRegistry): TideviewCore {
	return {
		discoverPlatforms: () => runPlatformDiscovery(registry),
		selectDefaultPlatformIndex,
		dispose: () => registry.disposeAll(),
	};
}
