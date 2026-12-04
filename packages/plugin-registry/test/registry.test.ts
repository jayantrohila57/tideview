import assert from "node:assert/strict";
import { it } from "node:test";

import type {
	PlatformDiscoveryEntry,
	PlatformEndpointCandidate,
} from "@tideview/contracts";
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
		async discoverEndpointCandidates(): Promise<
			readonly PlatformEndpointCandidate[]
		> {
			return [];
		},
		async probeEndpoint(): Promise<PlatformDiscoveryEntry> {
			return {
				platformId: id,
				displayName: id,
				connectionState: "unavailable",
				endpoints: [],
				activeEndpoint: null,
				engine: null,
				capabilities: EMPTY_PLATFORM_CAPABILITIES,
				errors: [],
				diagnostics: [],
			};
		},
		resolveCapabilities: () => EMPTY_PLATFORM_CAPABILITIES,
		async healthCheck() {
			return { healthy: false, errors: [] };
		},
		async dispose() {},
	};
}

it("register rejects duplicate platform ids", () => {
	const registry = new PluginRegistry();
	registry.register(stubPlugin("docker"));
	assert.throws(
		() => registry.register(stubPlugin("docker")),
		DuplicatePluginError,
	);
});

it("list returns registered plugins in insertion order", () => {
	const registry = new PluginRegistry();
	registry.register(stubPlugin("docker"));
	registry.register(stubPlugin("podman"));
	assert.deepEqual(
		registry.list().map((p) => p.descriptor.id),
		["docker", "podman"],
	);
});
