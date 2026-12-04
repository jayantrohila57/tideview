import { render } from "ink";

import { handleCliArgs, printHelp, printVersion } from "./cli.js";
import { PlatformDiscoveryScreen } from "./platform-discovery-screen.js";

const argv = process.argv.slice(2);
const mode = handleCliArgs(argv);

if (mode === "version") {
	printVersion();
	process.exit(0);
}

if (mode === "help") {
	printHelp();
	process.exit(0);
}

const { waitUntilExit } = render(<PlatformDiscoveryScreen />);
await waitUntilExit();
process.exit(0);
