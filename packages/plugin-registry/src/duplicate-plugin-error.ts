import type { PlatformId } from "@tideview/contracts";

export class DuplicatePluginError extends Error {
	readonly platformId: PlatformId;

	constructor(platformId: PlatformId) {
		super(`Plugin already registered for platform "${platformId}"`);
		this.name = "DuplicatePluginError";
		this.platformId = platformId;
	}
}
