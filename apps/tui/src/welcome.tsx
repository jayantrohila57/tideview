import {
	CLI_VERSION,
	DEVELOPMENT_STATUS,
	PRODUCT_NAME,
	TAGLINE,
} from "@tideview/brand";
import { Box, Text, useApp, useInput } from "ink";

export function WelcomeScreen() {
	const { exit } = useApp();

	useInput((input, key) => {
		if (input === "q" || key.escape) {
			exit();
		}
	});

	return (
		<Box flexDirection="column" padding={1}>
			<Text bold>{PRODUCT_NAME}</Text>
			<Text>{TAGLINE}</Text>
			<Text dimColor>Version {CLI_VERSION}</Text>
			<Text dimColor>{DEVELOPMENT_STATUS}</Text>
			<Text dimColor>Press q or Esc to exit</Text>
		</Box>
	);
}
