import type { TideviewCore } from "@tideview/contracts";
import { render } from "ink";

import { PlatformDiscoveryScreen } from "./platform-discovery-screen.js";

export async function runTui(core: TideviewCore): Promise<number> {
	const { waitUntilExit } = render(<PlatformDiscoveryScreen core={core} />);
	await waitUntilExit();
	return 0;
}
