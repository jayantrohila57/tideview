import type { PlatformDiscoveryReport } from "@tideview/contracts";

let sessionToken: string | null = null;

async function ensureSession(): Promise<string> {
	if (sessionToken) {
		return sessionToken;
	}
	const response = await fetch("/api/session");
	if (!response.ok) {
		throw new Error("Failed to obtain local API session.");
	}
	const body = (await response.json()) as { token: string };
	sessionToken = body.token;
	return sessionToken;
}

async function apiGet<T>(path: string): Promise<T> {
	const token = await ensureSession();
	const response = await fetch(path, {
		headers: {
			Authorization: `Bearer ${token}`,
		},
	});
	if (!response.ok) {
		throw new Error(`API ${path} failed (${response.status})`);
	}
	return (await response.json()) as T;
}

export function fetchPlatforms(): Promise<PlatformDiscoveryReport> {
	return apiGet<PlatformDiscoveryReport>("/api/platforms");
}

export function fetchHealth(): Promise<{ status: string }> {
	return fetch("/api/health").then(
		(res) => res.json() as Promise<{ status: string }>,
	);
}
