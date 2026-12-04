import type {
	DiscoveryError,
	PlatformCapabilities,
	PlatformDiscoveryEntry,
	PlatformEndpointCandidate,
	PlatformId,
} from "@tideview/contracts";

export interface PluginDescriptor {
	readonly id: PlatformId;
	readonly displayName: string;
	readonly pluginVersion: string;
	readonly sdkVersion: string;
}

export interface PluginHealthResult {
	readonly healthy: boolean;
	readonly message?: string;
	readonly errors: readonly DiscoveryError[];
}

export interface PlatformPlugin {
	readonly descriptor: PluginDescriptor;

	/** Enumerate local socket endpoints this plugin can try (read-only). */
	discoverEndpointCandidates: () => Promise<
		readonly PlatformEndpointCandidate[]
	>;

	/** Probe a single endpoint without mutating engine state. */
	probeEndpoint: (
		candidate: PlatformEndpointCandidate,
	) => Promise<PlatformDiscoveryEntry>;

	/** Declared capability map after a successful probe, or conservative defaults. */
	resolveCapabilities: () => PlatformCapabilities;

	/** Lightweight health signal for the active connection, if any. */
	healthCheck: () => Promise<PluginHealthResult>;

	/** Release resources held by the plugin instance. */
	dispose: () => Promise<void>;
}

export type PlatformPluginFactory = () => PlatformPlugin;
