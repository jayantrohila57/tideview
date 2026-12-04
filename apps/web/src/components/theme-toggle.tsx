"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";

function ThemeIcon({ theme }: { readonly theme: string | undefined }) {
	if (theme === "dark") {
		return <Moon className="size-4" aria-hidden={true} />;
	}
	if (theme === "light") {
		return <Sun className="size-4" aria-hidden={true} />;
	}
	return <Monitor className="size-4" aria-hidden={true} />;
}

export function ThemeToggle() {
	const { theme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	const icon = mounted ? (
		<ThemeIcon theme={theme} />
	) : (
		<Sun className="size-4" aria-hidden={true} />
	);

	return (
		<Menu>
			<MenuTrigger>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Theme"
					disabled={!mounted}
				>
					{icon}
				</Button>
			</MenuTrigger>
			<MenuPopup align="end">
				<MenuItem onClick={() => setTheme("light")}>
					<Sun className="size-4" aria-hidden={true} />
					Light
				</MenuItem>
				<MenuItem onClick={() => setTheme("dark")}>
					<Moon className="size-4" aria-hidden={true} />
					Dark
				</MenuItem>
				<MenuItem onClick={() => setTheme("system")}>
					<Monitor className="size-4" aria-hidden={true} />
					System
				</MenuItem>
			</MenuPopup>
		</Menu>
	);
}
