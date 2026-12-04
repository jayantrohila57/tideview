import type { PlatformEndpointCandidate } from "@tideview/contracts";

const DEFAULT_DOCKER_SOCKET = "/var/run/docker.sock";

function parseDockerHost(
	value: string | undefined,
): PlatformEndpointCandidate | null {
	if (!value) {
		return null;
	}
	const trimmed = value.trim();
	if (trimmed.startsWith("unix://")) {
		const path = trimmed.slice("unix://".length);
		if (!path) {
			return null;
		}
		return {
			endpoint: { scheme: "unix", path },
			label: `DOCKER_HOST (${path})`,
			source: "environment",
		};
	}
	// Tideview does not connect over unsecured TCP; ignore tcp:// and others.
	return null;
}

export function discoverDockerEndpointCandidates(): Promise<
	readonly PlatformEndpointCandidate[]
> {
	const candidates: PlatformEndpointCandidate[] = [];
	const fromEnv = parseDockerHost(process.env.DOCKER_HOST);
	if (fromEnv) {
		candidates.push(fromEnv);
	}

	const defaults: PlatformEndpointCandidate[] = [
		{
			endpoint: { scheme: "unix", path: DEFAULT_DOCKER_SOCKET },
			label: "Docker Engine (default socket)",
			source: "default",
		},
	];

	for (const candidate of defaults) {
		if (candidates.some((c) => c.endpoint.path === candidate.endpoint.path)) {
			continue;
		}
		candidates.push(candidate);
	}

	return Promise.resolve(candidates);
}
