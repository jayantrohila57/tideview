import { CLI_VERSION } from "@tideview/brand";
import type { TideviewCore } from "@tideview/contracts";
import type { FastifyInstance } from "fastify";

import { isAllowedApiOrigin, isLoopbackHost } from "./security.js";
import type { SessionAuth } from "./session.js";
import { isAuthorized } from "./session.js";

export interface RegisterApiOptions {
	readonly core: TideviewCore;
	readonly session: SessionAuth;
}

function headerValue(value: string | string[] | undefined): string | undefined {
	if (Array.isArray(value)) {
		return value[0];
	}
	return value;
}

export async function registerApiRoutes(
	app: FastifyInstance,
	options: RegisterApiOptions,
): Promise<void> {
	const { core, session } = options;

	app.addHook("onRequest", async (request, reply) => {
		if (!request.url.startsWith("/api/")) {
			return;
		}
		const host = headerValue(request.headers.host);
		const origin = headerValue(request.headers.origin);
		if (!isLoopbackHost(host)) {
			return reply.code(403).send({ error: "forbidden_host" });
		}
		if (!isAllowedApiOrigin(origin, host)) {
			return reply.code(403).send({ error: "forbidden_origin" });
		}
		const path = request.url.split("?")[0] ?? request.url;
		if (path === "/api/health" || path === "/api/session") {
			return;
		}
		const authHeader = headerValue(
			request.headers.authorization ?? request.headers["x-tideview-session"],
		);
		if (!isAuthorized(authHeader, session.token)) {
			return reply.code(401).send({ error: "unauthorized" });
		}
	});

	app.get("/api/health", async () => ({ status: "ok" }));

	app.get("/api/version", async () => ({
		name: "tideview",
		version: CLI_VERSION,
	}));

	app.get("/api/session", async (request, reply) => {
		if (!isLoopbackHost(headerValue(request.headers.host))) {
			return reply.code(403).send({ error: "forbidden_host" });
		}
		return { token: session.token };
	});

	app.get("/api/app/status", async () => ({
		ready: true,
		pluginCount: core.pluginCount,
	}));
}
