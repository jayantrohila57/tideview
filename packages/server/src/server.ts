import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";

import fastifyStatic from "@fastify/static";
import type { TideviewCore } from "@tideview/contracts";
import Fastify from "fastify";

import { registerApiRoutes } from "./api.js";
import { resolveWebRoot } from "./paths.js";
import { createSessionAuth } from "./session.js";

export interface StartServerOptions {
	readonly core: TideviewCore;
	readonly port: number;
	readonly host?: string;
	readonly openBrowser?: boolean;
	/** When omitted, bundled assets are resolved; pass `null` for API-only (dev with Vite). */
	readonly webRoot?: string | null;
}

async function isPortAvailable(port: number, host: string): Promise<boolean> {
	return new Promise((resolve) => {
		const tester = createServer();
		tester.once("error", () => resolve(false));
		tester.once("listening", () => {
			tester.close(() => resolve(true));
		});
		tester.listen(port, host);
	});
}

function openBrowser(url: string): void {
	if (process.platform === "darwin") {
		spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
		return;
	}
	if (process.platform === "win32") {
		spawn("cmd", ["/c", "start", "", url], {
			detached: true,
			stdio: "ignore",
		}).unref();
		return;
	}
	spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
}

export async function startTideviewServer(
	options: StartServerOptions,
): Promise<void> {
	const host = options.host ?? "127.0.0.1";
	const available = await isPortAvailable(options.port, host);
	if (!available) {
		throw new Error(`Port ${options.port} is already in use on ${host}.`);
	}

	const session = createSessionAuth();
	const webRoot =
		options.webRoot === null ? null : (options.webRoot ?? resolveWebRoot());
	if (webRoot !== null && !existsSync(webRoot)) {
		throw new Error(`Web root missing: ${webRoot}`);
	}

	const app = Fastify({ logger: false });
	await registerApiRoutes(app, { core: options.core, session });
	if (webRoot !== null) {
		await app.register(fastifyStatic, {
			root: webRoot,
			prefix: "/",
		});
	}

	app.setNotFoundHandler((request, reply) => {
		if (request.url.startsWith("/api/")) {
			return reply.code(404).send({ error: "not_found" });
		}
		if (webRoot === null) {
			return reply.code(404).send({ error: "not_found" });
		}
		return reply.sendFile("index.html");
	});

	const shutdown = async () => {
		await app.close();
		await options.core.dispose();
		process.exit(0);
	};
	process.on("SIGINT", () => {
		void shutdown();
	});
	process.on("SIGTERM", () => {
		void shutdown();
	});

	await app.listen({ port: options.port, host });
	const url = `http://${host}:${options.port}/`;
	process.stdout.write(`Tideview web listening on ${url}\n`);
	if (options.openBrowser) {
		try {
			openBrowser(url);
		} catch {
			process.stderr.write(
				`Could not open a browser automatically. Open ${url} manually.\n`,
			);
		}
	}
}
