import {
	DEVELOPMENT_STATUS,
	DESCRIPTION,
	PRODUCT_NAME,
	TAGLINE,
	VERSION,
} from "./metadata.js";

export function printVersion(): void {
	process.stdout.write(`${PRODUCT_NAME} ${VERSION}\n`);
}

export function printHelp(): void {
	const lines = [
		`${PRODUCT_NAME} ${VERSION} — ${TAGLINE}`,
		"",
		DESCRIPTION,
		"",
		"Usage:",
		"  tideview              Launch the terminal UI",
		"  tideview --version    Print version",
		"  tideview --help       Show this help",
		"",
		"Runtime:",
		"  Bun >= 1.3.14, or Node.js >= 26.4.0 with native FFI support",
		"",
		`Status: ${DEVELOPMENT_STATUS}`,
	];
	process.stdout.write(`${lines.join("\n")}\n`);
}

export function shouldRunTui(argv: readonly string[]): boolean {
	return !argv.some(
		(arg) =>
			arg === "--version" || arg === "-V" || arg === "--help" || arg === "-h",
	);
}

export function handleCliArgs(
	argv: readonly string[],
): "help" | "version" | "tui" {
	if (argv.some((arg) => arg === "--version" || arg === "-V")) {
		return "version";
	}
	if (argv.some((arg) => arg === "--help" || arg === "-h")) {
		return "help";
	}
	return "tui";
}
