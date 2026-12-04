import { randomBytes } from "node:crypto";

export interface SessionAuth {
	readonly token: string;
}

export function createSessionAuth(): SessionAuth {
	return { token: randomBytes(24).toString("hex") };
}

export function isAuthorized(
	header: string | undefined,
	expected: string,
): boolean {
	if (!header) {
		return false;
	}
	const [scheme, value] = header.split(/\s+/u, 2);
	if (scheme?.toLowerCase() === "bearer" && value === expected) {
		return true;
	}
	return header === expected;
}
