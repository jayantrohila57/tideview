import type { PlatformDiscoveryEntry } from "@tideview/contracts";
import { Box, Text } from "ink";
import type { ReactElement } from "react";

import {
	formatConnectionState,
	formatEndpoint,
	formatEngineVersion,
} from "./format.js";

interface PlatformRowsProps {
	readonly platforms: readonly PlatformDiscoveryEntry[];
	readonly selectedIndex: number;
}

export function PlatformRows({ platforms, selectedIndex }: PlatformRowsProps) {
	const rows: ReactElement[] = [];
	for (const [index, platform] of platforms.entries()) {
		const selectedRow = index === selectedIndex;
		const marker = selectedRow ? "›" : " ";
		const state = formatConnectionState(platform.connectionState);
		rows.push(
			<Box key={platform.platformId} flexDirection="column">
				<Text>
					{marker} {platform.displayName}{" "}
					<Text
						dimColor={platform.connectionState !== "connected"}
						color={
							platform.connectionState === "connected" ? "green" : undefined
						}
					>
						{state}
					</Text>
				</Text>
				<Text dimColor={true}> {formatEngineVersion(platform)}</Text>
				<Text dimColor={true}> {formatEndpoint(platform)}</Text>
			</Box>,
		);
	}
	return <>{rows}</>;
}
