import type { PlatformCapabilities } from "./capabilities.js";
import type {
	ConnectionState,
	PlatformEndpointCandidate,
} from "./connection.js";
import type { EngineInfo } from "./engine.js";
import type { DiscoveryError } from "./errors.js";
import type { PlatformId } from "./identity.js";

export interface EndpointProbeResult {
	readonly candidate: PlatformEndpointCandidate;
	readonly reachable: boolean;
	readonly connectionState: ConnectionState;
	readonly errors: readonly DiscoveryError[];
	readonly engine: EngineInfo | null;
}

export interface PlatformDiscoveryEntry {
	readonly platformId: PlatformId;
	readonly displayName: string;
	readonly connectionState: ConnectionState;
	readonly endpoints: readonly EndpointProbeResult[];
	readonly activeEndpoint: PlatformEndpointCandidate | null;
	readonly engine: EngineInfo | null;
	readonly capabilities: PlatformCapabilities;
	readonly errors: readonly DiscoveryError[];
	readonly diagnostics: readonly string[];
}

export interface PlatformDiscoveryReport {
	readonly discoveredAt: string;
	readonly platforms: readonly PlatformDiscoveryEntry[];
}
