import type { Fact } from "./facts.js";
import type { ResourceIdentity } from "./identity.js";

export interface ComposeProjectResource {
	readonly identity: ResourceIdentity;
	readonly projectName: Fact<string>;
	readonly configFiles: Fact<readonly string[]>;
	readonly serviceCount: Fact<number>;
}
