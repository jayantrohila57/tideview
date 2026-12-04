import type { Fact } from "./facts.js";
import type { ResourceIdentity } from "./identity.js";

export interface HostResource {
	readonly identity: ResourceIdentity;
	readonly hostname: Fact<string>;
}

export interface ContainerResource {
	readonly identity: ResourceIdentity;
	readonly name: Fact<string>;
	readonly image: Fact<string>;
	readonly state: Fact<string>;
}

export interface ImageResource {
	readonly identity: ResourceIdentity;
	readonly repository: Fact<string>;
	readonly tag: Fact<string>;
	readonly digest: Fact<string>;
}

export interface NetworkResource {
	readonly identity: ResourceIdentity;
	readonly name: Fact<string>;
	readonly driver: Fact<string>;
}

export interface VolumeResource {
	readonly identity: ResourceIdentity;
	readonly name: Fact<string>;
	readonly driver: Fact<string>;
}

export interface PortMapping {
	readonly containerPort: Fact<number>;
	readonly hostPort: Fact<number>;
	readonly protocol: Fact<"tcp" | "udp">;
}
