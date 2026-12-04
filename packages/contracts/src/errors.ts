export type PlatformErrorCode =
	| "endpoint_not_found"
	| "connection_refused"
	| "permission_denied"
	| "timeout"
	| "api_incompatible"
	| "parse_error"
	| "engine_unreachable"
	| "internal";

export interface PlatformError {
	readonly code: PlatformErrorCode;
	readonly message: string;
	readonly detail?: string;
	readonly retryable: boolean;
}

export function platformError(
	code: PlatformErrorCode,
	message: string,
	options?: { detail?: string; retryable?: boolean },
): PlatformError {
	return {
		code,
		message,
		detail: options?.detail,
		retryable: options?.retryable ?? false,
	};
}
