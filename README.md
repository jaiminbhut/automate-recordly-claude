# Recordly for Claude

Describe a demo video in plain words, and Claude writes the auto-video script
that [Recordly](https://www.recordly.dev) records it from. Recordly clicks and
types for you, records the screen, and exports an MP4.

> "Make a video that opens TextEdit, types a short welcome note, and zooms in
> while typing."

Claude writes the script and checks it. You open it in Recordly with
**Recordly → Run Auto-Video Script…**.

## Requirements

- A Mac with Recordly installed, in a version that has **Run Auto-Video
  Script…** in the Recordly menu
- Node.js 18 or newer, which Claude uses to check scripts
- Recordly needs **Screen Recording** and **Accessibility** permission
  (System Settings → Privacy & Security)

## Install

### Claude Code

```
/plugin marketplace add jaiminbhut/automate-recordly-claude
/plugin install recordly@automate-recordly-claude
```

Then ask for a video, for example: *"make a Recordly video that opens
github.com and searches for recordly"*. You can also call the skill directly
with `/recordly:auto-video-script`.

To update later:

```
/plugin marketplace update automate-recordly-claude
```

### Claude desktop app and claude.ai

1. Download `auto-video-script.zip` from the
   [latest release](https://github.com/jaiminbhut/automate-recordly-claude/releases/latest).
2. In Claude, open **Settings → Capabilities**, make sure code execution is
   on, and upload the zip under **Skills**.

Claude can write and check scripts there, but it can't read your screen
layout, so it will ask you for click positions or use keyboard shortcuts.

## Running a script

1. Open Recordly and select the screen to record.
2. Choose **Recordly → Run Auto-Video Script…** and pick the script.
3. Keep your hands off the mouse and keyboard while it runs. Press **⌘⇧Esc**
   to stop.
4. The MP4 is saved where the script's `output` says, or next to the script.

To find a point to click, press **⌘⇧4** and hover: the crosshair shows the
coordinates. Press **Esc** to cancel.

## For maintainers

`auto-video-parser.mjs` is compiled from Recordly's
`src/lib/autoVideo/script.ts`, so this skill accepts exactly what Recordly
accepts. After the script format changes, regenerate it from the Recordly
repo and bump `version` in `plugins/recordly/.claude-plugin/plugin.json`:

```sh
node_modules/.bin/esbuild src/lib/autoVideo/script.ts --format=esm --target=node18 \
  --banner:js="// Generated from Recordly's src/lib/autoVideo/script.ts. Do not edit by hand; see README.md to regenerate." \
  --outfile=../automate-recordly-claude/plugins/recordly/skills/auto-video-script/auto-video-parser.mjs
```

Check the repo before publishing:

```sh
claude plugin validate . --strict
```

Build the zip for claude.ai (the zip must contain the skill folder itself):

```sh
cd plugins/recordly/skills && zip -r ../../../auto-video-script.zip auto-video-script
```

## License

AGPL-3.0, the same as Recordly. See [LICENSE.md](LICENSE.md).
