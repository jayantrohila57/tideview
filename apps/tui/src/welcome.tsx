import { type KeyEvent, TextAttributes } from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { useCallback } from "react";
import {
	DEVELOPMENT_STATUS,
	PRODUCT_NAME,
	TAGLINE,
	VERSION,
} from "./metadata.js";

type WelcomeScreenProps = {
	onExit: () => void;
};

export function WelcomeScreen({ onExit }: WelcomeScreenProps) {
	const handleKey = useCallback(
		(event: KeyEvent) => {
			if (event.name === "q" || event.name === "escape") {
				onExit();
			}
		},
		[onExit],
	);

	useKeyboard(handleKey);

	return (
		<box flexGrow={1} justifyContent="center" alignItems="center">
			<box flexDirection="column" gap={1} alignItems="flex-start">
				<text attributes={TextAttributes.BOLD}>{PRODUCT_NAME}</text>
				<text>{TAGLINE}</text>
				<text attributes={TextAttributes.DIM}>Version {VERSION}</text>
				<text attributes={TextAttributes.DIM}>{DEVELOPMENT_STATUS}</text>
				<text attributes={TextAttributes.DIM}>Press q or Esc to exit</text>
			</box>
		</box>
	);
}
