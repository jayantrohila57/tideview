import type { PlatformCapabilities, PlatformId } from "@tideview/contracts";
import type { PlatformPlugin } from "@tideview/plugin-sdk";

import { DuplicatePluginError } from "./duplicate-plugin-error.js";
import { PluginNotFoundError } from "./plugin-not-found-error.js";

export class PluginRegistry {
	private readonly plugins = new Map<PlatformId, PlatformPlugin>();
	private initPromise: Promise<void> | null = null;

	register(plugin: PlatformPlugin): void {
		const { id } = plugin.descriptor;
		if (this.plugins.has(id)) {
			throw new DuplicatePluginError(id);
		}
		this.plugins.set(id, plugin);
	}

	get(platformId: PlatformId): PlatformPlugin {
		const plugin = this.plugins.get(platformId);
		if (!plugin) {
			throw new PluginNotFoundError(platformId);
		}
		return plugin;
	}

	tryGet(platformId: PlatformId): PlatformPlugin | undefined {
		return this.plugins.get(platformId);
	}

	list(): readonly PlatformPlugin[] {
		return [...this.plugins.values()];
	}

	async initializeAll(): Promise<void> {
		if (this.initPromise !== null) {
			return this.initPromise;
		}
		this.initPromise = Promise.all(
			[...this.plugins.values()].map((p) => p.initialize()),
		).then(() => undefined);
		return this.initPromise;
	}

	resolveCapabilities(platformId: PlatformId): PlatformCapabilities {
		return this.get(platformId).resolveCapabilities();
	}

	async disposeAll(): Promise<void> {
		await Promise.all([...this.plugins.values()].map((p) => p.dispose()));
		this.plugins.clear();
		this.initPromise = null;
	}
}
