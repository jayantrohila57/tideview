import { PRODUCT_NAME } from "@tideview/brand";
import { Layers, Network } from "lucide-react";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface AppShellProps {
	children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="border-b border-border">
				<div className="mx-auto flex h-12 w-full max-w-7xl items-center gap-4 px-4 sm:px-6">
					<div className="flex min-w-0 items-center gap-2">
						<span className="font-semibold tracking-tight text-foreground">
							{PRODUCT_NAME}
						</span>
						<Badge variant="outline" className="hidden sm:inline-flex">
							Web
						</Badge>
					</div>
					<nav className="flex items-center gap-1 text-sm" aria-label="Primary">
						<Button
							variant="ghost"
							size="sm"
							disabled={true}
							className="text-muted-foreground"
						>
							<Network className="size-3.5" />
							Platforms
						</Button>
						<Button
							variant="ghost"
							size="sm"
							disabled={true}
							className="text-muted-foreground"
						>
							<Layers className="size-3.5" />
							Resources
						</Button>
					</nav>
					<div className="ml-auto flex items-center gap-2">
						<ThemeToggle />
					</div>
				</div>
			</header>
			<div className="mx-auto flex w-full max-w-7xl flex-1 gap-0 px-4 py-4 sm:px-6 sm:py-6">
				<aside
					className="hidden w-52 shrink-0 border-r border-border pr-4 lg:block"
					aria-label="Inspector"
				>
					<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						Inspection
					</p>
					<p className="mt-2 text-sm text-muted-foreground">
						Resource detail and live updates will appear here.
					</p>
				</aside>
				<main className="min-w-0 flex-1 pl-0 lg:pl-6">{children}</main>
			</div>
			<footer className="border-t border-border">
				<div className="mx-auto flex h-10 max-w-7xl items-center px-4 text-xs text-muted-foreground sm:px-6">
					<span>Visualization-first infrastructure workspace</span>
					<Separator orientation="vertical" className="mx-3 h-4" />
					<span>Plugins: Docker, Podman, containerd (planned)</span>
				</div>
			</footer>
		</div>
	);
}
