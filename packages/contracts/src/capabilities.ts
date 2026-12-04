import type { Fact } from "./facts.js";

export interface PlatformCapabilities {
	readonly listContainers: Fact<boolean>;
	readonly listImages: Fact<boolean>;
	readonly listNetworks: Fact<boolean>;
	readonly listVolumes: Fact<boolean>;
	readonly composeProjects: Fact<boolean>;
	readonly events: Fact<boolean>;
	readonly streamingLogs: Fact<boolean>;
}

export const EMPTY_PLATFORM_CAPABILITIES: PlatformCapabilities = {
	listContainers: { kind: "unavailable", value: null, reason: "not probed" },
	listImages: { kind: "unavailable", value: null, reason: "not probed" },
	listNetworks: { kind: "unavailable", value: null, reason: "not probed" },
	listVolumes: { kind: "unavailable", value: null, reason: "not probed" },
	composeProjects: { kind: "unavailable", value: null, reason: "not probed" },
	events: { kind: "unavailable", value: null, reason: "not probed" },
	streamingLogs: { kind: "unavailable", value: null, reason: "not probed" },
};
