import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Teams app bundle ids to try (new desktop first, then classic).
 * On this Mac: Microsoft Teams.app → com.microsoft.teams2.
 */
const TEAMS_BUNDLE_IDS = [
	"com.microsoft.teams2",
	"com.microsoft.teams",
] as const;

type ExecFileError = Error & {
	stderr?: string | Buffer;
	stdout?: string | Buffer;
	code?: string | number;
};

/**
 * Sends a Teams keyboard shortcut via AppleScript on macOS:
 * remember frontmost app → activate Teams → keystroke → restore previous app.
 *
 * Requires:
 * - Automation: Stream Deck → System Events + Microsoft Teams
 * - Accessibility: Elgato Stream Deck (+ often osascript) for keystroke (error 1002)
 */
export async function runTeamsHotkey(key: string, usingCommandShift = true): Promise<void> {
	if (process.platform !== "darwin") {
		throw new Error("Teams hotkeys are only supported on macOS.");
	}

	const modifiers = usingCommandShift ? "command down, shift down" : "command down";
	// `contents of bid` unwraps AppleScript list item references.
	const script = `
tell application "System Events"
	set frontApp to name of first application process whose frontmost is true
end tell

set teamsActivated to false
repeat with bid in {${TEAMS_BUNDLE_IDS.map((id) => `"${id}"`).join(", ")}}
	try
		tell application id (contents of bid) to activate
		set teamsActivated to true
		exit repeat
	end try
end repeat

if teamsActivated is false then
	error "Microsoft Teams is not installed or could not be activated (tried com.microsoft.teams2 / com.microsoft.teams)"
end if

delay 0.15

tell application "System Events"
	keystroke "${escapeAppleScriptString(key)}" using {${modifiers}}
end tell

delay 0.05

try
	tell application frontApp to activate
end try
`;

	try {
		await execFileAsync("/usr/bin/osascript", ["-e", script], {
			timeout: 10_000,
			maxBuffer: 1024 * 1024,
		});
	} catch (error) {
		throw new Error(formatOsascriptError(error));
	}
}

function formatOsascriptError(error: unknown): string {
	const err = error as ExecFileError;
	const stderr = bufferToString(err.stderr).trim();
	const stdout = bufferToString(err.stdout).trim();
	const detail = stderr || stdout || err.message || String(error);

	if (detail.includes("1002") || /geen toestemming om toetsaanslagen|not allowed to send keystrokes/i.test(detail)) {
		return (
			"Accessibility denied for keystrokes (osascript error 1002). " +
			"Enable Toegankelijkheid for “Elgato Stream Deck” and “osascript”, then quit/reopen Stream Deck. " +
			`Detail: ${detail}`
		);
	}

	if (detail.includes("-1743") || /not authorized|niet gemachtigd/i.test(detail)) {
		return (
			"Automation denied (Apple Events -1743). " +
			"Enable Automatisering for Stream Deck → System Events and Microsoft Teams. " +
			`Detail: ${detail}`
		);
	}

	if (/could not be activated|not installed/i.test(detail)) {
		return detail;
	}

	return `osascript failed: ${detail}`;
}

function bufferToString(value: string | Buffer | undefined): string {
	if (value == null) {
		return "";
	}
	return typeof value === "string" ? value : value.toString("utf8");
}

function escapeAppleScriptString(value: string): string {
	return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
