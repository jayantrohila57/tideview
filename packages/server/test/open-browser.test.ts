import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test as it } from "node:test";

import {
	type BrowserSpawn,
	openBrowserInBackground,
} from "../src/open-browser.js";

function createFailingSpawn(): BrowserSpawn {
	return () => {
		const child = new EventEmitter();
		child.unref = () => {};
		queueMicrotask(() => {
			child.emit("error", new Error("ENOENT"));
		});
		return child as ReturnType<BrowserSpawn>;
	};
}

it("openBrowserInBackground reports manual URL on async spawn error", async () => {
	const url = "http://127.0.0.1:49111/";
	const messages: string[] = [];
	openBrowserInBackground(
		url,
		(message) => {
			messages.push(message);
		},
		createFailingSpawn(),
	);
	await new Promise<void>((resolve) => {
		setImmediate(() => resolve());
	});
	assert.equal(messages.length, 1);
	assert.match(messages[0] ?? "", /Could not open a browser automatically/u);
	assert.match(
		messages[0] ?? "",
		/Open http:\/\/127\.0\.0\.1:49111\/ manually/u,
	);
});

function expectedBrowserCommand(platform: NodeJS.Platform): string {
	if (platform === "darwin") {
		return "open";
	}
	if (platform === "win32") {
		return "cmd";
	}
	return "xdg-open";
}

it("openBrowserInBackground uses platform launcher paths", () => {
	const commands: string[] = [];
	const spawnStub: BrowserSpawn = (command) => {
		commands.push(command);
		const child = new EventEmitter();
		child.unref = () => {};
		return child as ReturnType<BrowserSpawn>;
	};
	openBrowserInBackground("http://127.0.0.1:1/", () => {}, spawnStub);
	assert.deepEqual(commands, [expectedBrowserCommand(process.platform)]);
});
