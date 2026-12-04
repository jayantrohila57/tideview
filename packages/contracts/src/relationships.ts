import type { ResourceIdentity } from "./identity.js";

export type RelationshipKind =
	| "runs-on"
	| "uses-image"
	| "attached-to-network"
	| "mounts-volume"
	| "exposes-port"
	| "member-of-compose";

export interface ResourceRelationship {
	readonly kind: RelationshipKind;
	readonly from: ResourceIdentity;
	readonly to: ResourceIdentity;
}
