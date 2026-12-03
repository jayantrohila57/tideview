#!/usr/bin/env node
import { formatVerifyResult, verifyArchitecture } from "./index.js";

const result = verifyArchitecture();
process.stdout.write(formatVerifyResult(result, process.cwd()));
if (!result.ok) {
	process.exit(1);
}
