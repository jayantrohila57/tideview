import type { PlatformDiscoveryReport } from "./discovery.js";

/** UI-independent application facade for platform discovery. */
export interface TideviewCore {
	discoverPlatforms: () => Promise<PlatformDiscoveryReport>;
	selectDefaultPlatformIndex: (report: PlatformDiscoveryReport) => number;
	dispose: () => Promise<void>;
}
