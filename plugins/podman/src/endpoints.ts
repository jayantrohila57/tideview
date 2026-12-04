import { access } from "node:fs/promises";

import type { PlatformEndpointCandidate } from "@tideview/contracts";

function parseContainerHost(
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
			label: `CONTAINER_HOST (${path})`,
			source: "environment",
		};
	}
	return null;
}

const ROOTFUL_CANDIDATES: readonly { path: string; label: string }[] = [
	{ path: "/run/podman/podman.sock", label: "Podman rootful (default)" },
	{
		path: "/var/run/podman/podman.sock",
		label: "Podman rootful (legacy path)",
	},
];

export async function discoverPodmanEndpointCandidates(): Promise<
	readonly PlatformEndpointCandidate[]
> {
	const candidates: PlatformEndpointCandidate[] = [];

	const fromEnv = parseContainerHost(process.env.CONTAINER_HOST);
	if (fromEnv) {
		candidates.push(fromEnv);
	}

	const runtimeDir = process.env.XDG_RUNTIME_DIR;
	if (runtimeDir) {
		const rootlessPath = `${runtimeDir}/podman/podman.sock`;
		candidates.push({
			endpoint: { scheme: "unix", path: rootlessPath },
			label: "Podman rootless (XDG_RUNTIME_DIR)",
			source: "heuristic",
		});
	}

	for (const { path, label } of ROOTFUL_CANDIDATES) {
		candidates.push({
			endpoint: { scheme: "unix", path },
			label,
			source: "default",
		});
	}

	const unique: PlatformEndpointCandidate[] = [];
	for (const candidate of candidates) {
		if (unique.some((c) => c.endpoint.path === candidate.endpoint.path)) {
			continue;
		}
		unique.push(candidate);
	}

	const checks = await Promise.all(
		unique.map(async (candidate) => {
			try {
				await access(candidate.endpoint.path);
				return { candidate, reachable: true as const };
			} catch {
				return { candidate, reachable: false as const };
			}
		}),
	);

	return [
		...checks
			.filter((entry) => entry.reachable)
			.map((entry) => entry.candidate),
		...checks
			.filter((entry) => !entry.reachable)
			.map((entry) => entry.candidate),
	];
}
