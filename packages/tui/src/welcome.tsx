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
			<Text bold={true}>{PRODUCT_NAME}</Text>
			<Text>{TAGLINE}</Text>
			<Text dimColor={true}>Version {CLI_VERSION}</Text>
			<Text dimColor={true}>{DEVELOPMENT_STATUS}</Text>
			<Text dimColor={true}>Press q or Esc to exit</Text>
		</Box>
	);
}
