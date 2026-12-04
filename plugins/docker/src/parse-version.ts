import type {
	DiscoveryError,
	EngineInfo,
	EngineVersionInfo,
} from "@tideview/contracts";
import {
	discoveryError,
	unavailableFact,
	verifiedFact,
} from "@tideview/contracts";

export interface DockerVersionJson {
	Version?: string;
	ApiVersion?: string;
	Os?: string;
	Arch?: string;
	KernelVersion?: string;
}

export function parseDockerVersionResponse(
	platformId: string,
	socketPath: string,
	statusCode: number,
	body: string,
): { engine: EngineInfo | null; errors: DiscoveryError[] } {
	if (statusCode < 200 || statusCode >= 300) {
		return {
			engine: null,
			errors: [
				discoveryError(
					"api_incompatible",
					`Docker API returned HTTP ${statusCode}`,
					{ detail: body.slice(0, 200), retryable: false },
				),
			],
		};
	}

	let parsed: DockerVersionJson;
	try {
		parsed = JSON.parse(body) as DockerVersionJson;
	} catch {
		return {
			engine: null,
			errors: [
				discoveryError("parse_error", "Failed to parse Docker /version JSON", {
					detail: body.slice(0, 200),
				}),
			],
		};
	}

	const version: EngineVersionInfo = {
		apiVersion: parsed.ApiVersion
			? verifiedFact(parsed.ApiVersion)
			: unavailableFact("missing ApiVersion in /version response"),
		engineVersion: parsed.Version
			? verifiedFact(parsed.Version)
			: unavailableFact("missing Version in /version response"),
		os: parsed.Os
			? verifiedFact(parsed.Os)
			: unavailableFact("missing Os in /version response"),
		arch: parsed.Arch
			? verifiedFact(parsed.Arch)
			: unavailableFact("missing Arch in /version response"),
		kernelVersion: parsed.KernelVersion
			? verifiedFact(parsed.KernelVersion)
			: unavailableFact("missing KernelVersion in /version response"),
	};

	return {
		engine: {
			platformId,
			endpoint: { scheme: "unix", path: socketPath },
			version,
		},
		errors: [],
	};
}
