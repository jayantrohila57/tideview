import type { ConnectionState, DiscoveryError } from "@tideview/contracts";

export function connectionStateFromErrors(
	errors: readonly DiscoveryError[],
): ConnectionState {
	if (errors.some((error) => error.code === "endpoint_not_found")) {
		return "unavailable";
	}
	if (errors.some((error) => error.code === "permission_denied")) {
		return "unavailable";
	}
	return "error";
}
