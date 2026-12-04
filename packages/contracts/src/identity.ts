/** Stable platform identifier (e.g. `docker`, `podman`). */
export type PlatformId = string;

/** Opaque resource identity within a platform scope. */
export interface ResourceIdentity {
	readonly platformId: PlatformId;
	readonly kind: ResourceKind;
	readonly id: string;
}

export type ResourceKind =
	| "host"
	| "engine"
	| "container"
	| "image"
	| "network"
	| "volume"
	| "port"
	| "compose-project";

export interface HostIdentity extends ResourceIdentity {
	readonly kind: "host";
}

export interface EngineIdentity extends ResourceIdentity {
	readonly kind: "engine";
}
