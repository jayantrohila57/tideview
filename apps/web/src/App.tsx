import { createBrowserRouter, RouterProvider } from "react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeProvider } from "@/components/theme-provider";
import { WelcomePage } from "@/routes/welcome";

const router = createBrowserRouter([
	{
		path: "/",
		element: (
			<AppShell>
				<WelcomePage />
			</AppShell>
		),
	},
]);

export default function App() {
	return (
		<ThemeProvider>
			<RouterProvider router={router} />
		</ThemeProvider>
	);
}
