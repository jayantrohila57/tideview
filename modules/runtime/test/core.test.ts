import assert from "node:assert/strict";
import { it } from "node:test";

import { EMPTY_PLATFORM_CAPABILITIES } from "@tideview/contracts";
import { PluginRegistry } from "@tideview/plugin-registry";
import type { PlatformPlugin } from "@tideview/plugin-sdk";
import { PLUGIN_SDK_VERSION } from "@tideview/plugin-sdk";

import { createTideviewCore } from "../src/core.js";

function createTrackingPlugin(id: string): PlatformPlugin & {
	initialized: boolean;
	disposed: boolean;
} {
	const state = { initialized: false, disposed: false };
	return {
		get initialized() {
			return state.initialized;
		},
		get disposed() {
			return state.disposed;
		},
		descriptor: {
			id,
			displayName: id,
			pluginVersion: "0.0.0",
			sdkVersion: PLUGIN_SDK_VERSION,
		},
		initialize: async () => {
			state.initialized = true;
		},
		resolveCapabilities: () => EMPTY_PLATFORM_CAPABILITIES,
		healthCheck: async () => ({ healthy: true, errors: [] }),
		dispose: async () => {
			state.disposed = true;
		},
	};
}

it("createTideviewCore initializes and disposes registered plugins", async () => {
	const registry = new PluginRegistry();
	const plugin = createTrackingPlugin("fixture");
	registry.register(plugin);
	const core = createTideviewCore(registry);

	assert.equal(core.pluginCount, 1);
	await core.initialize();
	assert.equal(plugin.initialized, true);
	await core.dispose();
	assert.equal(plugin.disposed, true);
	assert.equal(core.pluginCount, 0);
});
