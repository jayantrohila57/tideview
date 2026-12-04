import type {
	DiscoveryError,
	EndpointProbeResult,
	PlatformCapabilities,
	PlatformDiscoveryEntry,
	PlatformEndpointCandidate,
} from "@tideview/contracts";
import {
	discoveryError,
	EMPTY_PLATFORM_CAPABILITIES,
	unsupportedFact,
	verifiedFact,
} from "@tideview/contracts";
import type { PlatformPlugin, PluginHealthResult } from "@tideview/plugin-sdk";
import { PLUGIN_SDK_VERSION } from "@tideview/plugin-sdk";
import { UnixHttpError, unixHttpRequest } from "@tideview/transport";

import { discoverPodmanEndpointCandidates } from "./endpoints.js";
import { parsePodmanVersionResponse } from "./parse-version.js";
import { connectionStateFromErrors } from "./probe-state.js";

const PLUGIN_VERSION = "0.1.0";
const PLATFORM_ID = "podman";

export function createPodmanPlugin(): PlatformPlugin {
	let activeEndpoint: PlatformEndpointCandidate | null = null;
	let lastEngine: PlatformDiscoveryEntry["engine"] = null;

	return {
		descriptor: {
			id: PLATFORM_ID,
			displayName: "Podman",
			pluginVersion: PLUGIN_VERSION,
			sdkVersion: PLUGIN_SDK_VERSION,
		},

		async discoverEndpointCandidates() {
			return discoverPodmanEndpointCandidates();
		},

		async probeEndpoint(candidate) {
			const entry = await probePodmanEndpoint(candidate);
			if (entry.connectionState === "connected") {
				activeEndpoint = candidate;
				lastEngine = entry.engine;
			}
			return entry;
		},

		resolveCapabilities(): PlatformCapabilities {
			if (!(activeEndpoint && lastEngine)) {
				return EMPTY_PLATFORM_CAPABILITIES;
			}
			return {
				listContainers: verifiedFact(true),
				listImages: verifiedFact(true),
				listNetworks: verifiedFact(true),
				listVolumes: verifiedFact(true),
				composeProjects: unsupportedFact(
					"Compose project discovery is not implemented in Phase 01",
				),
				events: verifiedFact(true),
				streamingLogs: verifiedFact(true),
			};
		},

		async healthCheck(): Promise<PluginHealthResult> {
			if (!activeEndpoint) {
				return {
					healthy: false,
					message: "No connected Podman endpoint",
					errors: [],
				};
			}
			try {
				const ping = await unixHttpRequest({
					socketPath: activeEndpoint.endpoint.path,
					path: "/libpod/_ping",
					timeoutMs: 3000,
				});
				const healthy = ping.statusCode === 200;
				return {
					healthy,
					message: healthy ? "OK" : `Unexpected ping status ${ping.statusCode}`,
					errors: healthy
						? []
						: [
								discoveryError(
									"engine_unreachable",
									"Podman ping did not return 200",
								),
							],
				};
			} catch (error) {
				const errors =
					error instanceof UnixHttpError
						? error.errors
						: [
								discoveryError(
									"engine_unreachable",
									"Podman health check failed",
									{
										detail: String(error),
									},
								),
							];
				return { healthy: false, errors };
			}
		},

		async dispose() {
			activeEndpoint = null;
			lastEngine = null;
		},
	};
}

async function probePodmanEndpoint(
	candidate: PlatformEndpointCandidate,
): Promise<PlatformDiscoveryEntry> {
	const diagnostics: string[] = [];
	const errors: DiscoveryError[] = [];

	try {
		const versionResponse = await unixHttpRequest({
			socketPath: candidate.endpoint.path,
			path: "/libpod/version",
			timeoutMs: 5000,
		});

		const parsed = parsePodmanVersionResponse(
			PLATFORM_ID,
			candidate.endpoint.path,
			versionResponse.statusCode,
			versionResponse.body,
		);
		errors.push(...parsed.errors);

		let pingBody: string | undefined;
		try {
			const ping = await unixHttpRequest({
				socketPath: candidate.endpoint.path,
				path: "/libpod/_ping",
				timeoutMs: 3000,
			});
			if (ping.statusCode === 200) {
				pingBody = ping.body.trim();
			}
		} catch {
			diagnostics.push(
				"Podman /libpod/_ping failed; version response still used",
			);
		}

		const engine =
			parsed.engine && pingBody !== undefined
				? { ...parsed.engine, rawPing: verifiedFact(pingBody) }
				: parsed.engine;

		const connected = Boolean(engine) && errors.length === 0;
		const endpointResult: EndpointProbeResult = {
			candidate,
			reachable: connected,
			connectionState: connected ? "connected" : "error",
			errors,
			engine,
		};

		return {
			platformId: PLATFORM_ID,
			displayName: "Podman",
			connectionState: endpointResult.connectionState,
			endpoints: [endpointResult],
			activeEndpoint: connected ? candidate : null,
			engine,
			capabilities: connected
				? {
						listContainers: verifiedFact(true),
						listImages: verifiedFact(true),
						listNetworks: verifiedFact(true),
						listVolumes: verifiedFact(true),
						composeProjects: unsupportedFact(
							"Compose project discovery is not implemented in Phase 01",
						),
						events: verifiedFact(true),
						streamingLogs: verifiedFact(true),
					}
				: EMPTY_PLATFORM_CAPABILITIES,
			errors: endpointResult.errors,
			diagnostics,
		};
	} catch (error) {
		const mapped =
			error instanceof UnixHttpError
				? error.errors
				: [
						discoveryError("engine_unreachable", "Podman probe failed", {
							detail: String(error),
						}),
					];
		const state = connectionStateFromErrors(mapped);
		diagnostics.push(...mapped.map((e) => e.message));

		const endpointResult: EndpointProbeResult = {
			candidate,
			reachable: false,
			connectionState: state,
			errors: mapped,
			engine: null,
		};

		return {
			platformId: PLATFORM_ID,
			displayName: "Podman",
			connectionState: state,
			endpoints: [endpointResult],
			activeEndpoint: null,
			engine: null,
			capabilities: EMPTY_PLATFORM_CAPABILITIES,
			errors: mapped,
			diagnostics,
		};
	}
}
