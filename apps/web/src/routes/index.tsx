import { createFileRoute } from "@tanstack/react-router";

import { WelcomePage } from "../components/welcome-page.js";

export const Route = createFileRoute("/")({
	component: WelcomePage,
});
