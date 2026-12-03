import { handleCliArgs, printHelp, printVersion } from "./cli.js";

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

const { runTui } = await import("./tui.js");

try {
	await runTui();
	process.exit(0);
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	process.stderr.write(`tideview: ${message}\n`);
	process.exit(1);
}
