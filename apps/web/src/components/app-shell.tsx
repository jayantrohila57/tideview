"use client";

import { Link } from "@tanstack/react-router";
import { PRODUCT_NAME, TAGLINE } from "@tideview/brand";
import {
	ChevronRight,
	Container,
	LayoutDashboard,
	PanelLeftClose,
	PanelLeftOpen,
} from "lucide-react";
import type { ReactNode } from "react";
import { useId, useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Tooltip,
	TooltipPopup,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface AppShellProps {
	readonly children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
	const navId = useId();
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

	return (
		<TooltipProvider delay={400}>
			<div className="flex min-h-screen bg-background text-foreground">
				<aside
					className={cn(
						"flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200",
						sidebarCollapsed ? "w-12" : "w-52",
					)}
				>
					<div
						className={cn(
							"flex items-center gap-2 border-b border-sidebar-border px-2 py-2",
							sidebarCollapsed && "justify-center",
						)}
					>
						<Container
							className="size-4 shrink-0 text-muted-foreground"
							aria-hidden={true}
						/>
						{sidebarCollapsed ? null : (
							<div className="min-w-0 flex-1">
								<div className="truncate text-sm font-medium">
									{PRODUCT_NAME}
								</div>
								<p className="truncate text-[11px] text-muted-foreground">
									{TAGLINE}
								</p>
							</div>
						)}
						<Tooltip>
							<TooltipTrigger
								render={
									<Button
										variant="ghost"
										size="icon-xs"
										className="shrink-0"
										onClick={() => setSidebarCollapsed((c) => !c)}
										aria-expanded={!sidebarCollapsed}
										aria-controls={navId}
									/>
								}
							>
								{sidebarCollapsed ? (
									<PanelLeftOpen className="size-4" aria-hidden={true} />
								) : (
									<PanelLeftClose className="size-4" aria-hidden={true} />
								)}
							</TooltipTrigger>
							<TooltipPopup>
								{sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
							</TooltipPopup>
						</Tooltip>
					</div>
					<nav
						id={navId}
						className="flex flex-1 flex-col gap-0.5 p-1.5 text-sm"
						aria-label="Primary"
					>
						<Link
							to="/"
							className={cn(
								"flex items-center gap-2 rounded-md px-2 py-1.5 text-sidebar-foreground hover:bg-sidebar-accent",
								sidebarCollapsed && "justify-center px-1",
							)}
							activeProps={{
								className:
									"bg-sidebar-accent font-medium text-sidebar-accent-foreground",
							}}
						>
							<LayoutDashboard className="size-4 shrink-0" aria-hidden={true} />
							{sidebarCollapsed ? null : <span>Welcome</span>}
						</Link>
					</nav>
				</aside>
				<div className="flex min-w-0 flex-1 flex-col">
					<header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
						<Breadcrumb className="min-w-0 flex-1">
							<BreadcrumbList>
								<BreadcrumbItem>
									<span className="text-muted-foreground">Tideview</span>
								</BreadcrumbItem>
								<BreadcrumbSeparator>
									<ChevronRight className="size-3.5" aria-hidden={true} />
								</BreadcrumbSeparator>
								<BreadcrumbItem>
									<BreadcrumbPage>Welcome</BreadcrumbPage>
								</BreadcrumbItem>
							</BreadcrumbList>
						</Breadcrumb>
						<div className="flex flex-wrap items-center gap-2">
							<Separator orientation="vertical" className="mx-1 h-6" />
							<ThemeToggle />
						</div>
					</header>
					<main className="flex-1 overflow-auto p-3">{children}</main>
				</div>
			</div>
		</TooltipProvider>
	);
}
