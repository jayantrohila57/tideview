import assert from "node:assert/strict";
import { it } from "node:test";

import { EMPTY_PLATFORM_CAPABILITIES } from "@tideview/contracts";
import { PluginRegistry } from "@tideview/plugin-registry";
import type { PlatformPlugin } from "@tideview/plugin-sdk";
import { PLUGIN_SDK_VERSION } from "@tideview/plugin-sdk";

import { createTideviewCore } from "../src/core.js";

const stubPlugin: PlatformPlugin = {
	descriptor: {
		id: "stub",
		displayName: "stub",
		pluginVersion: "0",
		sdkVersion: PLUGIN_SDK_VERSION,
	},
	discoverEndpointCandidates: async () => [],
	probeEndpoint: async () => ({
		platformId: "stub",
		displayName: "stub",
		connectionState: "unavailable",
		endpoints: [],
		activeEndpoint: null,
		engine: null,
		capabilities: EMPTY_PLATFORM_CAPABILITIES,
		errors: [],
		diagnostics: [],
	}),
	resolveCapabilities: () => EMPTY_PLATFORM_CAPABILITIES,
	healthCheck: async () => ({ healthy: false, errors: [] }),
	dispose: async () => {},
};

it("createTideviewCore runs discovery through the registry", async () => {
	const registry = new PluginRegistry();
	registry.register(stubPlugin);
	const core = createTideviewCore(registry);
	const report = await core.discoverPlatforms();
	assert.equal(report.platforms.length, 1);
	await core.dispose();
});
