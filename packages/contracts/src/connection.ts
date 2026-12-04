/** Lifecycle state for a platform connection attempt. */
export type ConnectionState =
	| "unknown"
	| "detecting"
	| "available"
	| "connected"
	| "degraded"
	| "unavailable"
	| "error";

export type LocalSocketScheme = "unix";

/** Read-only local endpoint (no unsecured TCP sockets). */
export interface LocalSocketEndpoint {
	readonly scheme: LocalSocketScheme;
	readonly path: string;
}

export interface PlatformEndpointCandidate {
	readonly endpoint: LocalSocketEndpoint;
	readonly label: string;
	readonly source: "default" | "environment" | "heuristic";
}
