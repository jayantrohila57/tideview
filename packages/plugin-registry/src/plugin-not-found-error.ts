import type { PlatformId } from "@tideview/contracts";

export class PluginNotFoundError extends Error {
	readonly platformId: PlatformId;

	constructor(platformId: PlatformId) {
		super(`No plugin registered for platform "${platformId}"`);
		this.name = "PluginNotFoundError";
		this.platformId = platformId;
	}
}
