import { startTideviewServer } from "@tideview/server";

import { createDefaultTideviewCore } from "./bootstrap.js";

const port = Number.parseInt(process.env.TIDEVIEW_API_PORT ?? "4177", 10);
if (!Number.isFinite(port) || port < 1 || port > 65_535) {
	throw new Error("TIDEVIEW_API_PORT must be a valid TCP port.");
}

const core = createDefaultTideviewCore();

await startTideviewServer({
	core,
	port,
	openBrowser: false,
	webRoot: null,
});
