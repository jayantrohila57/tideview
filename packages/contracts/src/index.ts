export type { PlatformCapabilities } from "./capabilities.js";
export { EMPTY_PLATFORM_CAPABILITIES } from "./capabilities.js";
export type { ComposeProjectResource } from "./compose.js";
export type {
	ConnectionState,
	LocalSocketEndpoint,
	LocalSocketScheme,
	PlatformEndpointCandidate,
} from "./connection.js";
export type { TideviewCore } from "./core.js";
export type { PlatformError, PlatformErrorCode } from "./errors.js";
export { platformError } from "./errors.js";
export type {
	Fact,
	InformationKind,
} from "./facts.js";
export {
	unavailableFact,
	unsupportedFact,
	verifiedFact,
} from "./facts.js";
export type {
	EngineIdentity,
	HostIdentity,
	PlatformId,
	ResourceIdentity,
	ResourceKind,
} from "./identity.js";
export type {
	RelationshipKind,
	ResourceRelationship,
} from "./relationships.js";
export type {
	ContainerResource,
	HostResource,
	ImageResource,
	NetworkResource,
	PortMapping,
	VolumeResource,
} from "./resources.js";
