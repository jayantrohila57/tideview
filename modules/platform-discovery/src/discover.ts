import type {
	PlatformDiscoveryEntry,
	PlatformDiscoveryReport,
} from "@tideview/contracts";
import type { PluginRegistry } from "@tideview/plugin-registry";

function mergePlatformProbe(
	entries: PlatformDiscoveryEntry[],
): PlatformDiscoveryEntry {
	const first = entries[0];
	if (!first || entries.length === 1) {
		return (
			first ?? {
				platformId: "unknown",
				displayName: "unknown",
				connectionState: "unavailable",
				endpoints: [],
				activeEndpoint: null,
				engine: null,
				capabilities: {
					listContainers: { kind: "unavailable", value: null },
					listImages: { kind: "unavailable", value: null },
					listNetworks: { kind: "unavailable", value: null },
					listVolumes: { kind: "unavailable", value: null },
					composeProjects: { kind: "unavailable", value: null },
					events: { kind: "unavailable", value: null },
					streamingLogs: { kind: "unavailable", value: null },
				},
				errors: [],
				diagnostics: [],
			}
		);
	}

	const connected = entries.find((e) => e.connectionState === "connected");
	if (connected) {
		return {
			...connected,
			endpoints: entries.flatMap((e) => e.endpoints),
			diagnostics: [
				...connected.diagnostics,
				...entries.filter((e) => e !== connected).flatMap((e) => e.diagnostics),
			],
			errors: entries.flatMap((e) => e.errors),
		};
	}

	return {
		...first,
		endpoints: entries.flatMap((e) => e.endpoints),
		errors: entries.flatMap((e) => e.errors),
		diagnostics: entries.flatMap((e) => e.diagnostics),
		connectionState: first.connectionState,
	};
}

async function discoverSinglePlugin(
	plugin: ReturnType<PluginRegistry["list"]>[number],
): Promise<PlatformDiscoveryEntry> {
	const candidates = await plugin.discoverEndpointCandidates();
	if (candidates.length === 0) {
		return {
			platformId: plugin.descriptor.id,
			displayName: plugin.descriptor.displayName,
			connectionState: "unavailable",
			endpoints: [],
			activeEndpoint: null,
			engine: null,
			capabilities: plugin.resolveCapabilities(),
			errors: [],
			diagnostics: ["No local endpoints configured for this platform"],
		};
	}

	const probes = await Promise.all(
		candidates.map((candidate) => plugin.probeEndpoint(candidate)),
	);
	return mergePlatformProbe(probes);
}

async function discoverPluginPlatforms(
	registry: PluginRegistry,
): Promise<PlatformDiscoveryEntry[]> {
	await registry.initialize();
	const plugins = registry.list();
	return Promise.all(plugins.map((plugin) => discoverSinglePlugin(plugin)));
}

export async function runPlatformDiscovery(
	registry: PluginRegistry,
): Promise<PlatformDiscoveryReport> {
	const platforms = await discoverPluginPlatforms(registry);
	return {
		discoveredAt: new Date().toISOString(),
		platforms,
	};
}

export function selectDefaultPlatformIndex(
	report: PlatformDiscoveryReport,
): number {
	const connected = report.platforms
		.map((p, index) => ({ p, index }))
		.filter(({ p }) => p.connectionState === "connected");
	if (connected.length === 1) {
		return connected[0]?.index ?? 0;
	}
	if (connected.length > 1) {
		return connected[0]?.index ?? 0;
	}
	return 0;
}
