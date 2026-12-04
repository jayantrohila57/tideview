import { useQuery } from "@tanstack/react-query";
import type { PlatformDiscoveryEntry } from "@tideview/contracts";
import { AlertCircle, Server } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { fetchPlatforms } from "@/lib/api";
import { cn } from "@/lib/utils";

function engineVersionLine(entry: PlatformDiscoveryEntry): string {
	const version = entry.engine?.version.engineVersion;
	if (version?.kind === "verified" && version.value) {
		const api = entry.engine?.version.apiVersion;
		const apiLabel =
			api?.kind === "verified" && api.value ? ` · API ${api.value}` : "";
		return `engine ${version.value}${apiLabel} (verified)`;
	}
	return version?.reason ?? "engine version unavailable";
}

function endpointLine(entry: PlatformDiscoveryEntry): string {
	const endpoint = entry.activeEndpoint ?? entry.endpoints[0]?.candidate;
	return endpoint ? `unix://${endpoint.endpoint.path}` : "no endpoint probed";
}

export function PlatformDiscoveryPanel() {
	const { data, error, isLoading, isError } = useQuery({
		queryKey: ["platforms"],
		queryFn: fetchPlatforms,
	});
	const platforms = data?.platforms ?? [];
	const [selectedId, setSelectedId] = useState<string | null>(null);

	const selected = useMemo(() => {
		const fallback = platforms[0]?.platformId ?? null;
		const id = selectedId ?? fallback;
		return platforms.find((p) => p.platformId === id);
	}, [platforms, selectedId]);

	const selectPlatform = useCallback((platformId: string) => {
		setSelectedId(platformId);
	}, []);

	const firstError = selected?.errors[0]?.message;
	const firstDiagnostic = selected?.diagnostics[0];
	let diagnosticsBody: string;
	if (firstError) {
		diagnosticsBody = firstError;
	} else if (firstDiagnostic) {
		diagnosticsBody = firstDiagnostic;
	} else {
		diagnosticsBody =
			"Engine responded to version probes. Resource inventory is not implemented in Phase 02.";
	}

	return (
		<AppShell
			platforms={platforms}
			selectedPlatformId={selected?.platformId ?? null}
			onPlatformSelect={selectPlatform}
		>
			<div className="mx-auto max-w-4xl space-y-3">
				<div>
					<h1 className="text-sm font-medium">Platform discovery</h1>
					<p className="text-xs text-muted-foreground">
						Read-only probes against local Docker and Podman sockets.
					</p>
				</div>
				{isLoading ? (
					<p className="text-xs text-muted-foreground">Probing engines…</p>
				) : null}
				{isError ? (
					<p className="flex items-center gap-2 text-xs text-destructive">
						<AlertCircle className="size-4" aria-hidden={true} />
						{error instanceof Error ? error.message : "Discovery failed"}
					</p>
				) : null}
				<div className="rounded-lg border border-border bg-card">
					<ul className="divide-y divide-border">
						{platforms.map((platform) => (
							<li key={platform.platformId}>
								<button
									type="button"
									onClick={() => selectPlatform(platform.platformId)}
									className={cn(
										"flex w-full flex-col items-start gap-1 px-3 py-2 text-left hover:bg-muted/50",
										selected?.platformId === platform.platformId &&
											"bg-muted/70",
									)}
								>
									<span className="flex w-full items-center gap-2 text-sm font-medium">
										<Server
											className="size-4 text-muted-foreground"
											aria-hidden={true}
										/>
										<span className="flex-1 truncate">
											{platform.displayName}
										</span>
										<Badge variant="outline" className="shrink-0">
											{platform.connectionState}
										</Badge>
									</span>
									<span className="text-xs text-muted-foreground">
										{engineVersionLine(platform)}
									</span>
									<span className="font-mono text-[11px] text-muted-foreground">
										{endpointLine(platform)}
									</span>
								</button>
							</li>
						))}
					</ul>
					{platforms.length === 0 && !isLoading ? (
						<p className="px-3 py-4 text-xs text-muted-foreground">
							No container engines responded on this host.
						</p>
					) : null}
				</div>
				{selected ? (
					<section className="rounded-lg border border-border bg-card p-3 text-xs">
						<h2 className="mb-2 font-medium">Diagnostics</h2>
						<Separator className="mb-2" />
						<p
							className={
								firstError || firstDiagnostic
									? undefined
									: "text-muted-foreground"
							}
						>
							{diagnosticsBody}
						</p>
					</section>
				) : null}
			</div>
		</AppShell>
	);
}
