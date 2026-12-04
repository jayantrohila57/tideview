import assert from "node:assert/strict";
import { unlinkSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";

import { unixHttpRequest } from "../src/unix-http.js";

const unixSocketIt = process.platform === "win32" ? it.skip : it;

unixSocketIt(
	"unixHttpRequest reads JSON from a unix socket server",
	async () => {
		const socketPath = join(
			tmpdir(),
			`tideview-transport-${process.pid}-${Date.now()}.sock`,
		);
		const server = createServer((req, res) => {
			if (req.url === "/version") {
				res.writeHead(200, { "Content-Type": "application/json" });
				res.end(JSON.stringify({ Version: "27.4.0", ApiVersion: "1.47" }));
				return;
			}
			res.writeHead(404);
			res.end();
		});

		await new Promise<void>((resolve, reject) => {
			server.on("error", reject);
			server.listen(socketPath, () => resolve());
		});

		try {
			const response = await unixHttpRequest({
				socketPath,
				path: "/version",
			});
			assert.equal(response.statusCode, 200);
			assert.ok(response.body.includes("27.4.0"));
		} finally {
			await new Promise<void>((resolve) => server.close(() => resolve()));
			try {
				unlinkSync(socketPath);
			} catch {
				// socket may already be removed
			}
		}
	},
);
