import type { Metadata } from "next";
import "@fontsource-variable/geist";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
	title: "Tideview",
	description:
		"Tideview — see what you're running. Visualization-first container management.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning={true}>
			<body className="min-h-svh font-sans antialiased">
				<ThemeProvider>{children}</ThemeProvider>
			</body>
		</html>
	);
}
