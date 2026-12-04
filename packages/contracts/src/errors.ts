export type DiscoveryErrorCode =
	| "endpoint_not_found"
	| "connection_refused"
	| "permission_denied"
	| "timeout"
	| "api_incompatible"
	| "parse_error"
	| "engine_unreachable"
	| "internal";

export interface DiscoveryError {
	readonly code: DiscoveryErrorCode;
	readonly message: string;
	readonly detail?: string;
	readonly retryable: boolean;
}

export function discoveryError(
	code: DiscoveryErrorCode,
	message: string,
	options?: { detail?: string; retryable?: boolean },
): DiscoveryError {
	return {
		code,
		message,
		detail: options?.detail,
		retryable: options?.retryable ?? false,
	};
}
