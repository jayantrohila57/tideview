import {
	CLI_VERSION,
	DEVELOPMENT_STATUS,
	PRODUCT_NAME,
	TAGLINE,
} from "@tideview/brand";

import { AppShell } from "@/components/app-shell";

export function WelcomePage() {
	return (
		<AppShell>
			<div className="mx-auto max-w-lg space-y-3 py-6">
				<h1 className="text-lg font-semibold tracking-tight">{PRODUCT_NAME}</h1>
				<p className="text-sm text-muted-foreground">{TAGLINE}</p>
				<p className="text-xs text-muted-foreground">Version {CLI_VERSION}</p>
				<p className="text-sm text-muted-foreground">{DEVELOPMENT_STATUS}</p>
			</div>
		</AppShell>
	);
}
