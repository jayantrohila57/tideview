/** UI-independent application facade composed from modules and plugins. */
export interface TideviewCore {
	/** Number of platform plugins registered in the runtime composition root. */
	readonly pluginCount: number;
	initialize: () => Promise<void>;
	dispose: () => Promise<void>;
}
