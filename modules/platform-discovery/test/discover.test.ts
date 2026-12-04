import assert from "node:assert/strict";
import { it } from "node:test";

import type {
	PlatformDiscoveryEntry,
	PlatformEndpointCandidate,
} from "@tideview/contracts";
import { EMPTY_PLATFORM_CAPABILITIES, verifiedFact } from "@tideview/contracts";
import { PluginRegistry } from "@tideview/plugin-registry";
import type { PlatformPlugin } from "@tideview/plugin-sdk";
import { PLUGIN_SDK_VERSION } from "@tideview/plugin-sdk";

import {
	runPlatformDiscovery,
	selectDefaultPlatformIndex,
} from "../src/discover.js";

function mockPlugin(
	id: string,
	probe: (candidate: PlatformEndpointCandidate) => PlatformDiscoveryEntry,
): PlatformPlugin {
	return {
		descriptor: {
			id,
			displayName: id,
			pluginVersion: "0.0.0",
			sdkVersion: PLUGIN_SDK_VERSION,
		},
		async discoverEndpointCandidates() {
			return [
				{
					endpoint: { scheme: "unix", path: `/tmp/${id}.sock` },
					label: id,
					source: "default",
				},
			];
		},
		async probeEndpoint(candidate) {
			return probe(candidate);
		},
		resolveCapabilities: () => EMPTY_PLATFORM_CAPABILITIES,
		async healthCheck() {
			return { healthy: true, errors: [] };
		},
		async dispose() {},
	};
}

it("runPlatformDiscovery aggregates registered plugins", async () => {
	const registry = new PluginRegistry();
	registry.register(
		mockPlugin("alpha", () => ({
			platformId: "alpha",
			displayName: "alpha",
			connectionState: "connected",
			endpoints: [],
			activeEndpoint: null,
			engine: {
				platformId: "alpha",
				endpoint: { scheme: "unix", path: "/tmp/alpha.sock" },
				version: {
					apiVersion: verifiedFact("1"),
					engineVersion: verifiedFact("1"),
					os: verifiedFact("linux"),
					arch: verifiedFact("amd64"),
					kernelVersion: verifiedFact("1"),
				},
			},
			capabilities: EMPTY_PLATFORM_CAPABILITIES,
			errors: [],
			diagnostics: [],
		})),
	);
	registry.register(
		mockPlugin("beta", () => ({
			platformId: "beta",
			displayName: "beta",
			connectionState: "unavailable",
			endpoints: [],
			activeEndpoint: null,
			engine: null,
			capabilities: EMPTY_PLATFORM_CAPABILITIES,
			errors: [],
			diagnostics: ["socket missing"],
		})),
	);

	const report = await runPlatformDiscovery(registry);
	assert.equal(report.platforms.length, 2);
	assert.ok(report.discoveredAt);
});

it("selectDefaultPlatformIndex prefers connected platforms", () => {
	const report = {
		discoveredAt: "now",
		platforms: [
			{
				platformId: "a",
				displayName: "a",
				connectionState: "unavailable" as const,
				endpoints: [],
				activeEndpoint: null,
				engine: null,
				capabilities: EMPTY_PLATFORM_CAPABILITIES,
				errors: [],
				diagnostics: [],
			},
			{
				platformId: "b",
				displayName: "b",
				connectionState: "connected" as const,
				endpoints: [],
				activeEndpoint: null,
				engine: null,
				capabilities: EMPTY_PLATFORM_CAPABILITIES,
				errors: [],
				diagnostics: [],
			},
		],
	};
	assert.equal(selectDefaultPlatformIndex(report), 1);
});
