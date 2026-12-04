import type { TideviewCore } from "@tideview/contracts";
import { render } from "ink";

import { WelcomeScreen } from "./welcome.js";

export async function runTui(_core: TideviewCore): Promise<number> {
	const { waitUntilExit } = render(<WelcomeScreen />);
	await waitUntilExit();
	return 0;
}
