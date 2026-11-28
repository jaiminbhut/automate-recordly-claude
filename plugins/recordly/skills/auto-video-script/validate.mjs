#!/usr/bin/env node
// Checks a Recordly auto-video script with Recordly's own parser, then warns
// about things the parser allows but that usually break a recording.
// Needs Node.js 18 or newer and nothing else.
//
//   node validate.mjs <script.json>
//   node validate.mjs --displays

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseAutoVideoScript } from "./auto-video-parser.mjs";

/** Display bounds in screen points, top-left origin, main display first. */
function readDisplays() {
	if (process.platform !== "darwin") return null;
	const jxa = `
		ObjC.import("AppKit");
		const screens = $.NSScreen.screens.js;
		const mainHeight = screens[0].frame.size.height;
		JSON.stringify(screens.map((s) => {
			const f = s.frame;
			return { x: f.origin.x, y: mainHeight - (f.origin.y + f.size.height), width: f.size.width, height: f.size.height };
		}));`;
	try {
		return JSON.parse(
			execFileSync("osascript", ["-l", "JavaScript", "-e", jxa], { encoding: "utf8" }),
		);
	} catch {
		return null;
	}
}

function onSomeDisplay(displays, x, y) {
	return displays.some((d) => x >= d.x && x < d.x + d.width && y >= d.y && y < d.y + d.height);
}

const args = process.argv.slice(2);

if (args[0] === "--displays") {
	const displays = readDisplays();
	if (!displays) {
		console.log("Can't read displays here (it only works on the Mac that runs Recordly).");
		console.log("Ask for the screen size, or use keyboard steps instead of clicks.");
		process.exit(0);
	}
	displays.forEach((d, i) => {
		const label = i === 0 ? "main" : `display ${i + 1}`;
		console.log(
			`${label}: x ${d.x} to ${d.x + d.width - 1}, y ${d.y} to ${d.y + d.height - 1} (${d.width}×${d.height} points)`,
		);
	});
	process.exit(0);
}

if (args.length !== 1) {
	console.error("Usage: validate.mjs <script.json> | --displays");
	process.exit(2);
}

let text;
try {
	text = readFileSync(args[0], "utf8");
} catch (error) {
	console.error(`Could not read ${args[0]}: ${error.message}`);
	process.exit(1);
}

const result = parseAutoVideoScript(text);
if (!result.ok) {
	console.log(`INVALID: ${result.errors.length} error(s)`);
	for (const error of result.errors) console.log(`  - ${error}`);
	process.exit(1);
}

const { script } = result;
const warnings = [];
const displays = readDisplays();
let durationMs = 0;

script.steps.forEach((step, index) => {
	const at = `steps[${index}]`;
	durationMs += script.stepDelayMs;
	if (step.type === "move") durationMs += step.durationMs;
	if (step.type === "click") durationMs += step.moveDurationMs;
	if (step.type === "type") durationMs += step.text.length * step.delayMs;
	if (step.type === "wait") durationMs += step.ms;

	if ((step.type === "move" || step.type === "click") && displays) {
		if (!onSomeDisplay(displays, step.x, step.y)) {
			warnings.push(`${at} (${step.x}, ${step.y}) is not on any display`);
		}
	}

	if (step.type === "open") {
		const next = script.steps[index + 1];
		const waited = (next?.type === "wait" ? next.ms : 0) + script.stepDelayMs;
		if (next && waited < 1000) {
			const target = "app" in step ? step.app : step.url;
			warnings.push(
				`${at} opens ${target} with only ${waited} ms before the next step; add a wait of 1500 ms or more`,
			);
		}
	}
});

const last = script.steps[script.steps.length - 1];
if (last.type !== "wait") {
	warnings.push(
		"the last step isn't a wait, so the final state may be cut off; end with a wait of about 1000 ms",
	);
}

const scriptDir = path.dirname(path.resolve(args[0]));
const output = script.output
	? script.output === "~" || script.output.startsWith("~/")
		? path.join(os.homedir(), script.output.slice(1))
		: path.resolve(scriptDir, script.output)
	: `${path.join(scriptDir, path.basename(args[0], path.extname(args[0])))} <date time>.mp4`;

console.log(
	`OK: ${script.steps.length} steps, about ${Math.round(durationMs / 1000)} s of recording`,
);
console.log(`Export: ${script.export ? `${script.exportQuality} quality to ${output}` : "off"}`);
for (const warning of warnings) console.log(`WARNING: ${warning}`);
