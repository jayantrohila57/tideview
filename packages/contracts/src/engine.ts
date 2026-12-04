import type { LocalSocketEndpoint } from "./connection.js";
import type { Fact } from "./facts.js";
import type { PlatformId } from "./identity.js";

export interface EngineVersionInfo {
	readonly apiVersion: Fact<string>;
	readonly engineVersion: Fact<string>;
	readonly os: Fact<string>;
	readonly arch: Fact<string>;
	readonly kernelVersion: Fact<string>;
}

export interface EngineInfo {
	readonly platformId: PlatformId;
	readonly endpoint: LocalSocketEndpoint;
	readonly version: EngineVersionInfo;
	readonly rawPing?: Fact<string>;
}
