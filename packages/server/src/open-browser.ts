import { type ChildProcess, spawn } from "node:child_process";

export type OpenBrowserLaunch = (
	url: string,
	writeFallback: (message: string) => void,
	spawnBrowser?: BrowserSpawn,
) => void;

export type BrowserSpawn = (
	command: string,
	args: readonly string[],
	options: { detached: true; stdio: "ignore" },
) => ChildProcess;

const defaultSpawn: BrowserSpawn = (command, args, options) =>
	spawn(command, args, options);

interface DetachedBrowserLaunch {
	readonly spawnBrowser: BrowserSpawn;
	readonly command: string;
	readonly args: readonly string[];
	readonly url: string;
	readonly writeFallback: (message: string) => void;
}

function spawnBrowserDetached(options: DetachedBrowserLaunch): void {
	const child = options.spawnBrowser(options.command, options.args, {
		detached: true,
		stdio: "ignore",
	});
	child.on("error", () => {
		options.writeFallback(
			`Could not open a browser automatically. Open ${options.url} manually.\n`,
		);
	});
	child.unref();
}

/** Launches the system browser; async spawn failures print a manual URL instead of throwing. */
export function openBrowserInBackground(
	url: string,
	writeFallback: (message: string) => void,
	spawnBrowser: BrowserSpawn = defaultSpawn,
): void {
	if (process.platform === "darwin") {
		spawnBrowserDetached({
			spawnBrowser,
			command: "open",
			args: [url],
			url,
			writeFallback,
		});
		return;
	}
	if (process.platform === "win32") {
		spawnBrowserDetached({
			spawnBrowser,
			command: "cmd",
			args: ["/c", "start", "", url],
			url,
			writeFallback,
		});
		return;
	}
	spawnBrowserDetached({
		spawnBrowser,
		command: "xdg-open",
		args: [url],
		url,
		writeFallback,
	});
}
