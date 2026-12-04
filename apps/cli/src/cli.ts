import {
	CLI_VERSION,
	DESCRIPTION,
	DEVELOPMENT_STATUS,
	PRODUCT_NAME,
	TAGLINE,
} from "@tideview/brand";

export interface WebCommandOptions {
	readonly port: number;
	readonly openBrowser: boolean;
}

export type CliCommand =
	| { kind: "help" }
	| { kind: "version" }
	| { kind: "tui" }
	| { kind: "web"; options: WebCommandOptions };

const DEFAULT_WEB_PORT = 4177;

export function parseCliArgs(argv: readonly string[]): CliCommand {
	if (argv.some((arg) => arg === "--version" || arg === "-V")) {
		return { kind: "version" };
	}
	if (
		argv.length === 0 ||
		argv.some((arg) => arg === "--help" || arg === "-h")
	) {
		return argv.some((arg) => arg === "--help" || arg === "-h")
			? { kind: "help" }
			: { kind: "tui" };
	}

	const [sub, ...rest] = argv;
	if (sub === "tui") {
		return { kind: "tui" };
	}
	if (sub === "web") {
		return { kind: "web", options: parseWebOptions(rest) };
	}

	throw new Error(`Unknown command: ${sub ?? ""}. Run tideview --help.`);
}

function parseWebOptions(args: readonly string[]): WebCommandOptions {
	let port = DEFAULT_WEB_PORT;
	let openBrowser = true;

	for (let index = 0; index < args.length; index += 1) {
		const arg = args[index];
		if (arg === "--no-open") {
			openBrowser = false;
			continue;
		}
		if (arg === "--port") {
			const value = args[index + 1];
			if (!value) {
				throw new Error("--port requires a number.");
			}
			const parsed = Number.parseInt(value, 10);
			if (!Number.isFinite(parsed) || parsed < 1 || parsed > 65_535) {
				throw new Error(`Invalid port: ${value}`);
			}
			port = parsed;
			index += 1;
			continue;
		}
		throw new Error(`Unknown web option: ${arg}`);
	}

	return { port, openBrowser };
}

export function printVersion(): void {
	process.stdout.write(`${PRODUCT_NAME} ${CLI_VERSION}\n`);
}

export function printHelp(): void {
	const lines = [
		`${PRODUCT_NAME} ${CLI_VERSION} — ${TAGLINE}`,
		"",
		DESCRIPTION,
		"",
		"Usage:",
		"  tideview                 Launch the terminal UI",
		"  tideview tui             Launch the terminal UI",
		"  tideview web             Start local web dashboard (loopback)",
		"  tideview web --port 8080 Use a custom port",
		"  tideview web --no-open   Do not open a browser",
		"  tideview --version       Print version",
		"  tideview --help          Show this help",
		"",
		"Runtime: Node.js >= 20.11 (Active LTS)",
		"",
		`Status: ${DEVELOPMENT_STATUS}`,
	];
	process.stdout.write(`${lines.join("\n")}\n`);
}

export { DEFAULT_WEB_PORT };
