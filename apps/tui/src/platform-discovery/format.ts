import type {
	ConnectionState,
	PlatformDiscoveryEntry,
} from "@tideview/contracts";

export function formatConnectionState(state: ConnectionState): string {
	switch (state) {
		case "connected":
			return "connected";
		case "available":
			return "available";
		case "detecting":
			return "detecting…";
		case "degraded":
			return "degraded";
		case "unavailable":
			return "unavailable";
		case "error":
			return "error";
		default:
			return "unknown";
	}
}

export function formatEngineVersion(entry: PlatformDiscoveryEntry): string {
	const engineVersion = entry.engine?.version.engineVersion;
	if (!engineVersion) {
		return "engine version — unavailable";
	}
	if (engineVersion.kind === "verified" && engineVersion.value) {
		const api = entry.engine?.version.apiVersion;
		const apiLabel =
			api?.kind === "verified" && api.value ? ` API ${api.value}` : "";
		return `engine ${engineVersion.value}${apiLabel} (verified)`;
	}
	return `engine version — ${engineVersion.reason ?? engineVersion.kind}`;
}

export function formatEndpoint(entry: PlatformDiscoveryEntry): string {
	const endpoint = entry.activeEndpoint ?? entry.endpoints[0]?.candidate;
	if (!endpoint) {
		return "endpoint — none probed";
	}
	return `unix://${endpoint.endpoint.path}`;
}

export function formatPlatformHint(
	entry: PlatformDiscoveryEntry,
): string | null {
	if (entry.connectionState === "connected") {
		return null;
	}
	const firstError = entry.errors[0];
	if (firstError) {
		if (firstError.code === "permission_denied") {
			return "Add your user to the engine group or run with sufficient permissions.";
		}
		if (firstError.code === "endpoint_not_found") {
			return "Start the engine or install the platform; only local unix sockets are probed.";
		}
		if (firstError.code === "timeout") {
			return "Engine socket exists but did not respond in time.";
		}
		return firstError.message;
	}
	if (entry.diagnostics.length > 0) {
		return entry.diagnostics[0] ?? null;
	}
	return "Engine not detected on this host.";
}
