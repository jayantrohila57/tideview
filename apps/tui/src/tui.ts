import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { createElement } from "react";
import { WelcomeScreen } from "./welcome.js";

export async function runTui(): Promise<void> {
	const renderer = await createCliRenderer({ exitOnCtrlC: false });
	const root = createRoot(renderer);
	let closed = false;

	await new Promise<void>((resolve) => {
		const shutdown = () => {
			if (closed) {
				return;
			}
			closed = true;
			root.unmount();
			renderer.destroy();
			resolve();
		};

		for (const signal of ["SIGINT", "SIGTERM"] as const) {
			process.once(signal, shutdown);
		}

		root.render(createElement(WelcomeScreen, { onExit: shutdown }));
	});
}
