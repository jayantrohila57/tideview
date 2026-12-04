import { spawn, spawnSync } from "node:child_process";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join } from "node:path";

export interface WebSmokeOptions {
	readonly installDir: string;
	readonly tideviewBin: string;
	readonly env: NodeJS.ProcessEnv;
}

async function findFreePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = createServer();
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			if (!address || typeof address === "string") {
				server.close();
				reject(new Error("Could not allocate ephemeral port."));
				return;
			}
			const port = address.port;
			server.close((error) => {
				if (error) {
					reject(error);
					return;
				}
				resolve(port);
			});
		});
	});
}

function waitForListen(
	child: ReturnType<typeof spawn>,
	timeoutMs: number,
): Promise<string> {
	return new Promise((resolve, reject) => {
		let output = "";
		const timer = setTimeout(() => {
			reject(new Error("Web server did not start within timeout."));
		}, timeoutMs);
		const onData = (chunk: Buffer | string) => {
			output += chunk.toString();
			if (output.includes("listening on")) {
				clearTimeout(timer);
				child.stdout?.off("data", onData);
				child.stderr?.off("data", onData);
				resolve(output);
			}
		};
		child.stdout?.on("data", onData);
		child.stderr?.on("data", onData);
		child.on("error", (error) => {
			clearTimeout(timer);
			reject(error);
		});
		child.on("exit", (code) => {
			if (!output.includes("listening on")) {
				clearTimeout(timer);
				reject(
					new Error(
						`Web process exited before listening (code ${code ?? "?"}): ${output.slice(0, 400)}`,
					),
				);
			}
		});
	});
}

async function httpText(
	url: string,
	init?: RequestInit,
): Promise<{ status: number; body: string }> {
	const response = await fetch(url, init);
	const body = await response.text();
	return { status: response.status, body };
}

function rawHttpGet(
	host: string,
	port: number,
	path: string,
	headers: Record<string, string>,
): Promise<{ status: number; body: string }> {
	return new Promise((resolve, reject) => {
		const req = httpRequest(
			{
				host,
				port,
				path,
				method: "GET",
				headers,
			},
			(res) => {
				const chunks: Buffer[] = [];
				res.on("data", (chunk: Buffer) => chunks.push(chunk));
				res.on("end", () => {
					resolve({
						status: res.statusCode ?? 0,
						body: Buffer.concat(chunks).toString("utf8"),
					});
				});
			},
		);
		req.on("error", reject);
		req.end();
	});
}

export async function runTarballWebSmoke(
	options: WebSmokeOptions,
): Promise<void> {
	const port = await findFreePort();
	const base = `http://127.0.0.1:${port}`;
	const child = spawn(
		options.tideviewBin,
		["web", "--no-open", "--port", String(port)],
		{
			cwd: options.installDir,
			env: { ...options.env, NODE_ENV: "production" },
			stdio: ["ignore", "pipe", "pipe"],
		},
	);
	try {
		await waitForListen(child, 20_000);

		const health = await httpText(`${base}/api/health`);
		if (health.status !== 200 || !health.body.includes("ok")) {
			throw new Error(`GET /api/health failed: ${health.status}`);
		}

		const index = await httpText(`${base}/`);
		if (!(index.body.includes('id="root"') || index.body.includes("root"))) {
			throw new Error("GET / did not return SPA shell.");
		}

		const spa = await httpText(`${base}/platforms/deep/client-route`);
		if (spa.status !== 200 || !spa.body.includes("root")) {
			throw new Error("Client-side routing fallback failed.");
		}

		const sessionRes = await httpText(`${base}/api/session`);
		if (sessionRes.status !== 200) {
			throw new Error(`GET /api/session failed: ${sessionRes.status}`);
		}
		const session = JSON.parse(sessionRes.body) as { token?: string };
		if (!session.token) {
			throw new Error("Session token missing.");
		}

		const unauthorized = await httpText(`${base}/api/app/status`);
		if (unauthorized.status !== 401) {
			throw new Error(`Expected 401 without auth, got ${unauthorized.status}.`);
		}

		const status = await httpText(`${base}/api/app/status`, {
			headers: { Authorization: `Bearer ${session.token}` },
		});
		if (status.status !== 200) {
			throw new Error(`GET /api/app/status failed: ${status.status}`);
		}
		const parsed = JSON.parse(status.body) as { ready?: boolean };
		if (parsed.ready !== true) {
			throw new Error("GET /api/app/status did not report ready.");
		}

		const forbiddenHost = await rawHttpGet(
			"127.0.0.1",
			port,
			"/api/app/status",
			{
				Authorization: `Bearer ${session.token}`,
				Host: "evil.example.com",
			},
		);
		if (forbiddenHost.status !== 403) {
			throw new Error(
				`Expected 403 for bad Host, got ${forbiddenHost.status}.`,
			);
		}

		const forbiddenOrigin = await rawHttpGet(
			"127.0.0.1",
			port,
			"/api/app/status",
			{
				Authorization: `Bearer ${session.token}`,
				Host: `127.0.0.1:${port}`,
				Origin: "http://evil.example.com",
			},
		);
		if (forbiddenOrigin.status !== 403) {
			throw new Error(
				`Expected 403 for bad Origin, got ${forbiddenOrigin.status}.`,
			);
		}

		const conflict = spawnSync(
			options.tideviewBin,
			["web", "--no-open", "--port", String(port)],
			{
				cwd: options.installDir,
				encoding: "utf8",
				env: { ...options.env, NODE_ENV: "production" },
			},
		);
		const conflictOut = `${conflict.stdout}\n${conflict.stderr}`;
		if (conflict.status === 0 || !conflictOut.includes("already in use")) {
			throw new Error("Port conflict was not rejected.");
		}
	} finally {
		child.kill("SIGTERM");
		await new Promise<void>((resolve) => {
			const timer = setTimeout(() => {
				child.kill("SIGKILL");
				resolve();
			}, 5000);
			child.on("exit", () => {
				clearTimeout(timer);
				resolve();
			});
		});
	}
}

export function resolveInstalledTideviewBin(installDir: string): string {
	return join(installDir, "node_modules", ".bin", "tideview");
}
