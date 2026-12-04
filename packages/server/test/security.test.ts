import assert from "node:assert/strict";
import { it } from "node:test";

import { isAllowedApiOrigin, isLoopbackHost } from "../src/security.js";

it("isLoopbackHost accepts localhost and 127.0.0.1", () => {
	assert.equal(isLoopbackHost("127.0.0.1:4177"), true);
	assert.equal(isLoopbackHost("localhost:8080"), true);
	assert.equal(isLoopbackHost("evil.example.com"), false);
});

it("isAllowedApiOrigin rejects non-loopback origins", () => {
	assert.equal(
		isAllowedApiOrigin("https://evil.example.com", "127.0.0.1:4177"),
		false,
	);
	assert.equal(
		isAllowedApiOrigin("http://127.0.0.1:4177", "127.0.0.1:4177"),
		true,
	);
});
