import assert from "node:assert/strict";
import { it } from "node:test";

import { ptyTranscriptShowsWelcome } from "../src/release-artifact.js";

it("ptyTranscriptShowsWelcome accepts tagline with ANSI and newlines", () => {
	const transcript =
		"\u001b[1mTideview\u001b[0m\nSee what you're running.\nPress q or Esc to exit\n";
	assert.equal(ptyTranscriptShowsWelcome(transcript), true);
});

it("ptyTranscriptShowsWelcome rejects empty or unrelated PTY output", () => {
	assert.equal(ptyTranscriptShowsWelcome(""), false);
	assert.equal(ptyTranscriptShowsWelcome("Raw mode is not supported"), false);
});
