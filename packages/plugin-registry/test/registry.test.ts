import assert from "node:assert/strict";
import { it } from "node:test";

import { EMPTY_PLATFORM_CAPABILITIES } from "@tideview/contracts";
import type { PlatformPlugin } from "@tideview/plugin-sdk";
import { PLUGIN_SDK_VERSION } from "@tideview/plugin-sdk";

import { DuplicatePluginError, PluginRegistry } from "../src/index.js";

function stubPlugin(id: string): PlatformPlugin {
	return {
		descriptor: {
			id,
			displayName: id,
			pluginVersion: "0.0.0",
			sdkVersion: PLUGIN_SDK_VERSION,
		},
		initialize: async () => {},
		resolveCapabilities: () => EMPTY_PLATFORM_CAPABILITIES,
		async healthCheck() {
			return { healthy: true, errors: [] };
		},
		async dispose() {},
	};
}

it("register rejects duplicate platform ids", () => {
	const registry = new PluginRegistry();
	registry.register(stubPlugin("fixture-a"));
	assert.throws(
		() => registry.register(stubPlugin("fixture-a")),
		DuplicatePluginError,
	);
});

it("list returns registered plugins in insertion order", () => {
	const registry = new PluginRegistry();
	registry.register(stubPlugin("fixture-a"));
	registry.register(stubPlugin("fixture-b"));
	assert.deepEqual(
		registry.list().map((p) => p.descriptor.id),
		["fixture-a", "fixture-b"],
	);
});

it("initializeAll runs once and disposeAll clears plugins", async () => {
	const registry = new PluginRegistry();
	let initCount = 0;
	const plugin: PlatformPlugin = {
		...stubPlugin("fixture-init"),
		initialize: async () => {
			initCount += 1;
		},
	};
	registry.register(plugin);
	await registry.initializeAll();
	await registry.initializeAll();
	assert.equal(initCount, 1);
	await registry.disposeAll();
	assert.equal(registry.list().length, 0);
});
