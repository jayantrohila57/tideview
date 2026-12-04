import { CLI_VERSION, PRODUCT_NAME, TAGLINE } from "@tideview/brand";
import type { PlatformDiscoveryReport } from "@tideview/contracts";
import {
	runPlatformDiscovery,
	selectDefaultPlatformIndex,
} from "@tideview/module-platform-discovery";
import { Box, Text, useApp, useInput } from "ink";
import { useEffect, useMemo, useState } from "react";

import { createDefaultPluginRegistry } from "./composition/registry.js";
import {
	formatConnectionState,
	formatPlatformHint,
} from "./platform-discovery/format.js";
import { PlatformRows } from "./platform-discovery/platform-rows.js";

type LoadState =
	| { status: "loading" }
	| { status: "ready"; report: PlatformDiscoveryReport; selectedIndex: number }
	| { status: "error"; message: string };

export function PlatformDiscoveryScreen() {
	const { exit } = useApp();
	const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

	useEffect(() => {
		let cancelled = false;
		const registry = createDefaultPluginRegistry();

		runPlatformDiscovery(registry)
			.then(async (report) => {
				if (cancelled) {
					await registry.disposeAll();
					return;
				}
				const selectedIndex = selectDefaultPlatformIndex(report);
				setLoadState({ status: "ready", report, selectedIndex });
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					setLoadState({
						status: "error",
						message: error instanceof Error ? error.message : String(error),
					});
				}
			});

		return () => {
			cancelled = true;
			registry.disposeAll().catch(() => undefined);
		};
	}, []);

	const connectedCount = useMemo(() => {
		if (loadState.status !== "ready") {
			return 0;
		}
		return loadState.report.platforms.filter(
			(p) => p.connectionState === "connected",
		).length;
	}, [loadState]);

	useInput((input, key) => {
		if (input === "q" || key.escape) {
			exit();
			return;
		}
		if (loadState.status !== "ready") {
			return;
		}
		const { report, selectedIndex } = loadState;
		if (key.upArrow) {
			const next = Math.max(0, selectedIndex - 1);
			setLoadState({ status: "ready", report, selectedIndex: next });
		}
		if (key.downArrow) {
			const next = Math.min(report.platforms.length - 1, selectedIndex + 1);
			setLoadState({ status: "ready", report, selectedIndex: next });
		}
	});

	const selected =
		loadState.status === "ready"
			? loadState.report.platforms[loadState.selectedIndex]
			: undefined;

	return (
		<Box flexDirection="column" padding={1}>
			<Text bold={true}>{PRODUCT_NAME}</Text>
			<Text>{TAGLINE}</Text>
			<Text dimColor={true}>Version {CLI_VERSION}</Text>
			<Text> </Text>
			<Text bold={true}>Platform discovery</Text>
			{loadState.status === "loading" ? (
				<Text dimColor={true}>Probing local container engines…</Text>
			) : null}
			{loadState.status === "error" ? (
				<Text color="red">Discovery failed: {loadState.message}</Text>
			) : null}
			{loadState.status === "ready" ? (
				<>
					<Text dimColor={true}>
						{connectedCount} connected · {loadState.report.platforms.length}{" "}
						registered · read-only probes
					</Text>
					<Text> </Text>
					<PlatformRows
						platforms={loadState.report.platforms}
						selectedIndex={loadState.selectedIndex}
					/>
					{selected ? (
						<>
							<Text> </Text>
							<Text bold={true}>Selected</Text>
							<Text>
								{selected.displayName} —{" "}
								{formatConnectionState(selected.connectionState)}
							</Text>
							{formatPlatformHint(selected) ? (
								<Text wrap="wrap">{formatPlatformHint(selected)}</Text>
							) : (
								<Text dimColor={true}>
									Engine responded to version and health probes. Resource lists
									are not shown in Phase 01.
								</Text>
							)}
						</>
					) : null}
				</>
			) : null}
			<Text> </Text>
			<Text dimColor={true}>
				{connectedCount > 1 ? "↑/↓ select platform · " : ""}
				Press q or Esc to exit
			</Text>
		</Box>
	);
}
