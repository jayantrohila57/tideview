import { request as httpRequest } from "node:http";

import type { PlatformError } from "@tideview/contracts";
import { platformError } from "@tideview/contracts";

export interface UnixHttpRequestOptions {
	readonly socketPath: string;
	readonly path: string;
	readonly method?: "GET" | "HEAD";
	readonly headers?: Record<string, string>;
	readonly timeoutMs?: number;
}

export interface UnixHttpResponse {
	readonly statusCode: number;
	readonly body: string;
	readonly headers: Record<string, string | string[] | undefined>;
}

export class UnixHttpError extends Error {
	readonly errors: readonly PlatformError[];

	constructor(errors: readonly PlatformError[]) {
		super(errors.map((e) => e.message).join("; "));
		this.name = "UnixHttpError";
		this.errors = errors;
	}
}

const DEFAULT_TIMEOUT_MS = 5000;

export function unixHttpRequest(
	options: UnixHttpRequestOptions,
): Promise<UnixHttpResponse> {
	const {
		socketPath,
		path,
		method = "GET",
		headers = {},
		timeoutMs = DEFAULT_TIMEOUT_MS,
	} = options;

	return new Promise((resolve, reject) => {
		const req = httpRequest(
			{
				socketPath,
				path,
				method,
				headers: {
					Host: "localhost",
					Accept: "application/json",
					...headers,
				},
			},
			(res) => {
				let body = "";
				res.setEncoding("utf8");
				res.on("data", (chunk: string) => {
					body += chunk;
				});
				res.on("end", () => {
					resolve({
						statusCode: res.statusCode ?? 0,
						body,
						headers: res.headers,
					});
				});
			},
		);

		req.setTimeout(timeoutMs, () => {
			req.destroy();
			reject(
				new UnixHttpError([
					platformError("timeout", `Request timed out after ${timeoutMs}ms`, {
						detail: `${method} ${path} via ${socketPath}`,
						retryable: true,
					}),
				]),
			);
		});

		req.on("error", (cause: NodeJS.ErrnoException) => {
			const code = mapNodeError(cause);
			reject(new UnixHttpError([code]));
		});

		req.end();
	});
}

function mapNodeError(error: NodeJS.ErrnoException): PlatformError {
	if (error.code === "EACCES" || error.code === "EPERM") {
		return platformError(
			"permission_denied",
			"Permission denied connecting to engine socket",
			{ detail: error.message, retryable: false },
		);
	}
	if (error.code === "ENOENT") {
		return platformError("endpoint_not_found", "Engine socket not found", {
			detail: error.message,
			retryable: false,
		});
	}
	if (error.code === "ECONNREFUSED") {
		return platformError(
			"connection_refused",
			"Engine refused the connection",
			{ detail: error.message, retryable: true },
		);
	}
	return platformError("engine_unreachable", "Failed to reach engine socket", {
		detail: error.message,
		retryable: true,
	});
}
