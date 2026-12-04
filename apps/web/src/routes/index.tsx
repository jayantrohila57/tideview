import { createFileRoute } from "@tanstack/react-router";

import { PlatformDiscoveryPanel } from "../components/platform-discovery-panel.js";

export const Route = createFileRoute("/")({
	component: PlatformDiscoveryPanel,
});
