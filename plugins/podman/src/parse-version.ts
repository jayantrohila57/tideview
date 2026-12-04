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

export interface PodmanVersionJson {
	Version?: string;
	APIVersion?: string;
	Os?: string;
	Arch?: string;
	KernelVersion?: string;
	BuildTime?: string;
}

export function parsePodmanVersionResponse(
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
					`Podman API returned HTTP ${statusCode}`,
					{ detail: body.slice(0, 200), retryable: false },
				),
			],
		};
	}

	let parsed: PodmanVersionJson;
	try {
		parsed = JSON.parse(body) as PodmanVersionJson;
	} catch {
		return {
			engine: null,
			errors: [
				discoveryError(
					"parse_error",
					"Failed to parse Podman /libpod/version JSON",
					{
						detail: body.slice(0, 200),
					},
				),
			],
		};
	}

	const version: EngineVersionInfo = {
		apiVersion: parsed.APIVersion
			? verifiedFact(parsed.APIVersion)
			: unavailableFact("missing APIVersion in /libpod/version response"),
		engineVersion: parsed.Version
			? verifiedFact(parsed.Version)
			: unavailableFact("missing Version in /libpod/version response"),
		os: parsed.Os
			? verifiedFact(parsed.Os)
			: unavailableFact("missing Os in /libpod/version response"),
		arch: parsed.Arch
			? verifiedFact(parsed.Arch)
			: unavailableFact("missing Arch in /libpod/version response"),
		kernelVersion: parsed.KernelVersion
			? verifiedFact(parsed.KernelVersion)
			: unavailableFact("missing KernelVersion in /libpod/version response"),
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
