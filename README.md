# Sclyp MCP

Sclyp MCP lets an AI agent edit video in the Sclyp app on your computer. It connects Claude, Codex, Cursor and other MCP clients to [Sclyp](https://sclyp.app/), a desktop video editor and screen recorder for Windows and macOS. You see every edit on a normal timeline, where you can change or undo it.

This repository holds only the MCP server and the client plugins. They do nothing on their own: the Sclyp app must be installed and running. Get it at [sclyp.app](https://sclyp.app/).

## Requirements

- [Sclyp](https://sclyp.app/downloads/) for Windows x64 or macOS 15 or later on Apple Silicon, running on the same computer and under the same user account as your agent. Editing needs paid access: see [pricing](https://sclyp.app/pricing/).
- MCP control turned on in Sclyp: **Settings → Application settings**.
- [Node.js](https://nodejs.org/) 22 or later. Claude Desktop brings its own.

The Sclyp app can also install a plugin for Claude Code and Codex, or create an extension for Claude Desktop, from **Settings → Application settings → Sclyp plugins**. Use either that plugin or this one, not both: each connection keeps its own project selection.

## Install

### Claude Code

```bash
claude plugin marketplace add BlackOduvanchik/sclyp-mcp
claude plugin install sclyp@sclyp
```

Start a new session.

### Claude Desktop

Download `sclyp.mcpb` from the [Releases page](https://github.com/BlackOduvanchik/sclyp-mcp/releases), open it in Claude Desktop and confirm the installation.

### Codex

```bash
codex plugin marketplace add BlackOduvanchik/sclyp-mcp
codex plugin add sclyp@sclyp
```

Start a new local chat.

### Cursor and other MCP clients

Clone this repository, then add the server to `~/.cursor/mcp.json` with the full path to your copy:

```json
{
  "mcpServers": {
    "sclyp": {
      "command": "node",
      "args": ["/full/path/to/sclyp-mcp/plugins/sclyp/server/server.mjs"]
    }
  }
}
```

On Windows, write the path with forward slashes, for example `C:/tools/sclyp-mcp/plugins/sclyp/server/server.mjs`. Other MCP clients that start a local server over STDIO use the same command and argument; the name and place of their settings file differ.

### Check the connection

Ask the agent: "Call get_status on Sclyp and tell me the version." If it reports that Sclyp is unavailable, open Sclyp and turn on MCP control.

## Tools

The server offers 242 tools. The main groups:

| Group | What the agent does | Examples |
| --- | --- | --- |
| Project | Checks the connection, opens a project, works in the background | `get_status`, `open_project`, `background_status` |
| Timeline | Reads tracks, cuts and moves clips, undoes edits | `read_timeline`, `split_at`, `apply_commands`, `undo` |
| Speech | Transcribes, finds phrases, pauses and false starts | `transcribe`, `search_transcript`, `find_pauses` |
| Captions | Creates and styles captions | `reels_captions_create`, `reels_captions_style` |
| Framing | Tracks a face or object, reframes, blurs an area | `track_clip`, `auto_reframe`, `set_region_blur` |
| Graphics and sound | Adds animated titles and sound effects, lowers music under speech | `motion_create`, `sfx_place`, `duck_music` |
| Recipes | Reads your saved editing rules and applies them | `recipes_list`, `recipe_read`, `recipe_plan` |
| Screen recording | Asks to record; you approve and pick the source in Sclyp | `recording_start`, `recording_result` |
| Problems and undo | Explains a failed step and undoes one chosen edit | `diagnose`, `problem_action`, `read_journal`, `revert_edit` |
| Drafts and calendar | Prepares local drafts of finished videos; you review them in Sclyp | `prepare_publication`, `list_publications` |
| Review and export | Looks at frames, exports an MP4 and checks the file | `capture_frame`, `export_video`, `qa_file` |

In Sclyp 0.5.115 you cannot sign in to YouTube, TikTok or Instagram, so the publishing tools upload nothing. Export an MP4 and upload it yourself.

Update the Sclyp app and this plugin together. A tool that is newer than your app reports an error.

## What stays on your computer

- Footage, projects and finished files stay on your drive. Transcription, tracking and export run locally in Sclyp. For some features the app first downloads a model.
- The server talks only to the Sclyp app on `127.0.0.1`. The server has no analytics and downloads nothing.
- Your agent receives the project details, transcripts and frames that it asks for, and may send them to its AI service. How that service keeps them depends on your account there.
- `send_support_report` sends a message, and diagnostics if requested, to Sclyp support.
- With MCP control on, the agent can edit and save projects without asking each time. Connect only an agent you trust.

[The plugin's README](plugins/sclyp/README.md) lists everything the server runs and reads. See also the [privacy policy](https://sclyp.app/privacy/).

## FFmpeg for two checks

`audit_speech_cuts` and `find_screen_activity` decode source files with FFmpeg. Install it on `PATH`, or set `SCLYP_FFMPEG` to its full path. All other tools use the app.

## Support

- Guide: https://sclyp.app/mcp/
- E-mail: support@mail.sclyp.app

## Licence

Apache-2.0, see [LICENSE](LICENSE). Copyright 2026 Sclyp contributors. The Sclyp desktop app itself is a separate product.
