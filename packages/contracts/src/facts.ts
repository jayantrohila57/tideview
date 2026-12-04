/**
 * How a value was obtained. Distinguishes verified API data from gaps and inference.
 */
export type InformationKind =
	| "verified"
	| "unavailable"
	| "unsupported"
	| "inferred";

export interface Fact<T> {
	readonly kind: InformationKind;
	readonly value: T | null;
	readonly reason?: string;
}

export function verifiedFact<T>(value: T): Fact<T> {
	return { kind: "verified", value };
}

export function unavailableFact<T>(reason: string): Fact<T> {
	return { kind: "unavailable", value: null, reason };
}

export function unsupportedFact<T>(reason: string): Fact<T> {
	return { kind: "unsupported", value: null, reason };
}
