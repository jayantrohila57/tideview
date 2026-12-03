import {
	DESCRIPTION,
	DEVELOPMENT_STATUS,
	PRODUCT_NAME,
	TAGLINE,
	WEB_VERSION,
} from "@tideview/brand";

import { Badge } from "@/components/ui/badge";

export function WelcomePage() {
	return (
		<div className="flex h-full min-h-[calc(100svh-8.5rem)] flex-col gap-6">
			<section className="space-y-2">
				<div className="flex flex-wrap items-center gap-2">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
						{PRODUCT_NAME}
					</h1>
					<Badge variant="secondary">v{WEB_VERSION}</Badge>
				</div>
				<p className="text-base text-foreground sm:text-lg">{TAGLINE}</p>
				<p className="max-w-2xl text-sm text-muted-foreground">{DESCRIPTION}</p>
				<p className="text-sm text-muted-foreground">{DEVELOPMENT_STATUS}</p>
			</section>

			<section
				className="flex min-h-[min(420px,55vh)] flex-1 flex-col rounded-lg border border-dashed border-border bg-muted/30"
				aria-label="Visualization canvas"
			>
				<div className="flex items-center justify-between border-b border-border px-4 py-2">
					<span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						Canvas
					</span>
					<span className="text-xs text-muted-foreground">
						Live topology — not connected
					</span>
				</div>
				<div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
					<p className="text-sm font-medium text-foreground">
						Visualization surface reserved
					</p>
					<p className="max-w-md text-sm text-muted-foreground">
						Platform switching, resource graphs, and real-time infrastructure
						updates will render in this viewport.
					</p>
				</div>
			</section>
		</div>
	);
}
