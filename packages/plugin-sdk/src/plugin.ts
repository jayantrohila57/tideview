import type {
	PlatformCapabilities,
	PlatformError,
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
	readonly errors: readonly PlatformError[];
}

export interface PlatformPlugin {
	readonly descriptor: PluginDescriptor;

	initialize: () => Promise<void>;

	/** Declared capability map for this platform integration. */
	resolveCapabilities: () => PlatformCapabilities;

	/** Lightweight health signal without side effects beyond the check itself. */
	healthCheck: () => Promise<PluginHealthResult>;

	dispose: () => Promise<void>;
}

export type PlatformPluginFactory = () => PlatformPlugin;
