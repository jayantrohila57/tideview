import { createDefaultTideviewCore } from "./bootstrap.js";
import { parseCliArgs, printHelp, printVersion } from "./cli.js";

const argv = process.argv.slice(2);

try {
	const command = parseCliArgs(argv);

	if (command.kind === "version") {
		printVersion();
		process.exit(0);
	}

	if (command.kind === "help") {
		printHelp();
		process.exit(0);
	}

	const core = createDefaultTideviewCore();

	if (command.kind === "tui") {
		const { runTui } = await import("@tideview/tui");
		const code = await runTui(core);
		process.exit(code);
	}

	if (command.kind === "web") {
		const { startTideviewServer } = await import("@tideview/server");
		await startTideviewServer({
			core,
			port: command.options.port,
			openBrowser: command.options.openBrowser,
		});
	}
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	process.stderr.write(`${message}\n`);
	process.exit(1);
}
