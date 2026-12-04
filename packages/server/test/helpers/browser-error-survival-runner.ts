import { EventEmitter } from "node:events";
import { createServer } from "node:net";

import type { TideviewCore } from "@tideview/contracts";

import {
	type BrowserSpawn,
	openBrowserInBackground,
} from "../../src/open-browser.js";
import { startTideviewServer } from "../../src/server.js";

async function pickPort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const tester = createServer();
		tester.once("error", reject);
		tester.listen(0, "127.0.0.1", () => {
			const address = tester.address();
			if (address === null || typeof address === "string") {
				reject(new Error("Could not allocate test port."));
				return;
			}
			const { port } = address;
			tester.close(() => resolve(port));
		});
	});
}

const failingSpawn: BrowserSpawn = () => {
	const child = new EventEmitter();
	child.unref = () => {};
	queueMicrotask(() => {
		child.emit("error", new Error("ENOENT"));
	});
	return child as ReturnType<BrowserSpawn>;
};

const core: TideviewCore = {
	pluginCount: 0,
	initialize: async () => {},
	dispose: async () => {},
};

const port = await pickPort();

void startTideviewServer({
	core,
	port,
	host: "127.0.0.1",
	webRoot: null,
	openBrowser: true,
	openBrowserLaunch: (url, writeFallback) => {
		openBrowserInBackground(url, writeFallback, failingSpawn);
	},
});

setTimeout(() => {
	process.exit(0);
}, 1000);
