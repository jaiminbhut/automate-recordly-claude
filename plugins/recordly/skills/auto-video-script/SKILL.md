---
name: auto-video-script
description: Write, fix, or explain Recordly auto-video scripts, the JSON files that Recordly runs on macOS to click, type, and record a demo or tutorial video, then export it as an MP4. Use when someone wants a screen-recorded demo made automatically with Recordly, asks for an auto-video script, or has a script that fails validation.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/validate.mjs *)
---

# Recordly auto-video scripts

An auto-video script is a JSON file. Recordly (macOS only) runs it from
**Recordly → Run Auto-Video Script…**. It starts recording, performs each step
with real mouse and keyboard input, stops recording, and exports an MP4.

The person runs the script in Recordly. You write it. You never run it, and
you never drive input yourself.

**Requirements:** a Mac with Recordly installed, in a version whose
**Recordly** menu has **Run Auto-Video Script…**. Get Recordly from
[recordly.dev](https://www.recordly.dev). The checks below need Node.js 18 or newer.

**The validator** is `validate.mjs`, in the same folder as this file. In the
commands below, `${CLAUDE_SKILL_DIR}` is that folder. If it wasn't replaced
with a real path, use the folder this file is in.

## Workflow

1. **Get the demo.** Ask what the video should show, step by step, if the
   request doesn't already say. Ask which app or website it uses.
2. **Read the displays.** Run
   `node ${CLAUDE_SKILL_DIR}/validate.mjs --displays`. It prints
   each display's bounds in screen points. The main display starts at 0,0.
   If it can't read displays (you're not running on their Mac), ask for the
   screen size or stick to keyboard steps.
3. **Write the script** following the format below. Save it where the person
   asks. If they don't say, save it on their Desktop.
4. **Validate it.** Run
   `node ${CLAUDE_SKILL_DIR}/validate.mjs <path-to-script.json>`.
   Fix every error and rerun it until it prints `OK`. Mention any warnings
   that remain.
5. **Tell them how to run it.** Select the screen to record in Recordly,
   choose **Recordly → Run Auto-Video Script…**, and pick the file. **⌘⇧Esc**
   stops a run. Recordly needs Screen Recording and Accessibility permission.

## Coordinates: never guess

You can't see the screen. Don't invent click coordinates and present them as
right.

- Prefer keyboard steps, which don't depend on window positions: `cmd+l` to
  focus the address bar, `tab` to move between fields, and app shortcuts such
  as `cmd+n`, `cmd+f`, and `cmd+,`.
- When a click is unavoidable, ask the person for the point. They press
  **⌘⇧4** and hover over the target: the crosshair shows x and y. They press
  **Esc** to cancel without taking a screenshot.
- If you must draft before they answer, write a `comment` on that step saying
  the coordinates are placeholders, and list them in your reply.
- Coordinates are screen **points**, not pixels, measured from the top-left of
  the main display. Displays left of or above the main one have negative
  coordinates.

## Format

```json
{
  "version": 1,
  "name": "Short title",
  "stepDelayMs": 400,
  "export": true,
  "output": "my-demo.mp4",
  "exportQuality": "good",
  "steps": [
    { "type": "open", "url": "https://example.com" },
    { "type": "wait", "ms": 2500 }
  ]
}
```

| Field | Required | Default | Notes |
|---|---|---|---|
| `version` | yes | | Always `1` |
| `steps` | yes | | 1 to 1000 steps |
| `name` | no | | Title |
| `stepDelayMs` | no | 400 | Pause after every step, 0 to 600000 |
| `export` | no | true | Export an MP4 when recording ends |
| `output` | no | next to the script | Must end in `.mp4`. A relative path is resolved from the script's folder. `~/` means the home folder. Without it, the video is saved next to the script as `<script name> <date time>.mp4`. |
| `exportQuality` | no | good | `medium`, `good`, `high`, `source` |
| `comment` | no | | Ignored. Also allowed on every step. |

Unknown fields are errors.

### Steps

| type | Fields | Defaults and limits |
|---|---|---|
| `open` | `url` **or** `app`, never both | `url` must be a full URL with a scheme. `app` is a name (`Safari`), a bundle ID (`com.apple.Safari`), or an absolute path. |
| `move` | `x`, `y`, `durationMs` | durationMs 600, max 10000 |
| `click` | `x`, `y`, `button`, `count`, `moveDurationMs` | button `left` (or `right`, `middle`). count 1 to 3. The cursor glides to the point first, moveDurationMs 600. |
| `type` | `text`, `delayMs` | delayMs 60 per character, max 2000. text max 10000 characters. `\n` presses Enter. |
| `key` | `combo` | See key combos below |
| `scroll` | `dy`, `dx` | Lines, from -1000 to 1000. Positive dy scrolls down. Needs at least one of the two. |
| `wait` | `ms` | 0 to 600000 |
| `zoom` | | Adds a zoom to the video at this moment |

### Key combos

`modifier+modifier+key`, case-insensitive.

- Modifiers: `cmd` (`command`, `meta`), `ctrl` (`control`), `alt` (`opt`,
  `option`), `shift`, `fn`.
- Keys: any single character, or `enter` (`return`), `tab`, `space`,
  `escape` (`esc`), `backspace`, `forwarddelete` (`del`), `up`, `down`,
  `left`, `right`, `home`, `end`, `pageup` (`pgup`), `pagedown` (`pgdn`),
  `f1` to `f20`.
- `cmd++` means Cmd and the plus key.

## Rules that make videos work

- Put a `wait` of 1500 to 3000 ms after every `open`. Apps and pages need
  time to load, and steps run whether or not they're ready.
- Put a short `wait` after steps that open menus, dialogs, or new pages.
- Recordly starts and stops recording by itself. Don't add steps for that,
  and don't tell the person to press Record.
- Use `zoom` right before the moment viewers should look closely, such as
  typing into a field or clicking a small control.
- Typing at the default 60 ms per character reads naturally. Lower it for
  long text that doesn't matter, raise it for text viewers should read.
- Avoid steps that need a login, a password, or real personal data. A script
  types its text in plain sight in the video.
- End with a `wait` of about 1000 ms so the final state is visible before
  recording stops.
- An existing file at `output` is replaced (Recordly warns before the run
  starts). Say so if the person points `output` at a file that matters.

## Example

Opens TextEdit, writes two lines, and zooms in while typing. Uses keyboard
steps only, so it works on any screen layout.

```json
{
  "version": 1,
  "name": "TextEdit demo",
  "output": "textedit-demo.mp4",
  "steps": [
    { "type": "open", "app": "TextEdit" },
    { "type": "wait", "ms": 2000 },
    { "type": "key", "combo": "cmd+n" },
    { "type": "wait", "ms": 800 },
    { "type": "zoom" },
    { "type": "type", "text": "Hello from Recordly!\n" },
    { "type": "type", "text": "This video was recorded by a script.", "delayMs": 40 },
    { "type": "key", "combo": "cmd+a" },
    { "type": "wait", "ms": 1000 }
  ]
}
```
