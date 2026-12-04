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

import { discoverDockerEndpointCandidates } from "./endpoints.js";
import { parseDockerVersionResponse } from "./parse-version.js";
import { connectionStateFromErrors } from "./probe-state.js";

const PLUGIN_VERSION = "0.1.0";
const PLATFORM_ID = "docker";

export function createDockerPlugin(): PlatformPlugin {
	let activeEndpoint: PlatformEndpointCandidate | null = null;
	let lastEngine: PlatformDiscoveryEntry["engine"] = null;

	return {
		descriptor: {
			id: PLATFORM_ID,
			displayName: "Docker Engine",
			pluginVersion: PLUGIN_VERSION,
			sdkVersion: PLUGIN_SDK_VERSION,
		},

		async discoverEndpointCandidates() {
			return discoverDockerEndpointCandidates();
		},

		async probeEndpoint(candidate) {
			return probeDockerEndpoint(candidate, (entry) => {
				if (entry.connectionState === "connected") {
					activeEndpoint = candidate;
					lastEngine = entry.engine;
				}
				return entry;
			});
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
					message: "No connected Docker endpoint",
					errors: [],
				};
			}
			try {
				const ping = await unixHttpRequest({
					socketPath: activeEndpoint.endpoint.path,
					path: "/_ping",
					method: "GET",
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
									"Docker ping did not return 200",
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
									"Docker health check failed",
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

async function probeDockerEndpoint(
	candidate: PlatformEndpointCandidate,
	onSuccess: (entry: PlatformDiscoveryEntry) => PlatformDiscoveryEntry,
): Promise<PlatformDiscoveryEntry> {
	const diagnostics: string[] = [];
	const errors: DiscoveryError[] = [];

	let endpointResult: EndpointProbeResult;

	try {
		const versionResponse = await unixHttpRequest({
			socketPath: candidate.endpoint.path,
			path: "/version",
			timeoutMs: 5000,
		});

		let pingBody: string | undefined;
		try {
			const ping = await unixHttpRequest({
				socketPath: candidate.endpoint.path,
				path: "/_ping",
				timeoutMs: 3000,
			});
			if (ping.statusCode === 200) {
				pingBody = ping.body.trim();
			}
		} catch {
			diagnostics.push("Docker /_ping failed; version response still used");
		}

		const parsed = parseDockerVersionResponse(
			PLATFORM_ID,
			candidate.endpoint.path,
			versionResponse.statusCode,
			versionResponse.body,
		);
		errors.push(...parsed.errors);

		const engine =
			parsed.engine && pingBody !== undefined
				? {
						...parsed.engine,
						rawPing: verifiedFact(pingBody),
					}
				: parsed.engine;

		const connected = Boolean(engine) && errors.length === 0;
		endpointResult = {
			candidate,
			reachable: connected,
			connectionState: connected ? "connected" : "error",
			errors,
			engine,
		};
	} catch (error) {
		const mapped =
			error instanceof UnixHttpError
				? error.errors
				: [
						discoveryError("engine_unreachable", "Docker probe failed", {
							detail: String(error),
						}),
					];
		errors.push(...mapped);
		const state = connectionStateFromErrors(mapped);
		endpointResult = {
			candidate,
			reachable: false,
			connectionState: state,
			errors: mapped,
			engine: null,
		};
		diagnostics.push(...mapped.map((e) => e.message));
	}

	const entry: PlatformDiscoveryEntry = {
		platformId: PLATFORM_ID,
		displayName: "Docker Engine",
		connectionState: endpointResult.connectionState,
		endpoints: [endpointResult],
		activeEndpoint: endpointResult.reachable ? candidate : null,
		engine: endpointResult.engine,
		capabilities: endpointResult.reachable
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

	return endpointResult.reachable ? onSuccess(entry) : entry;
}
