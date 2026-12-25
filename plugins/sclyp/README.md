# Sclyp plugin

This plugin connects your AI agent to Sclyp, a desktop video editor and screen recorder for Windows and macOS. The agent can cut footage, add captions and graphics, check frames and export an MP4 in the Sclyp app that runs on the same computer.

## Requirements

- The [Sclyp app](https://sclyp.app/downloads/), installed and running. Editing in Sclyp needs paid access: see [pricing](https://sclyp.app/pricing/).
- MCP control turned on in Sclyp: Settings → Application settings.
- Node.js 22 or later.

## Install in Claude Code

```bash
claude plugin marketplace add BlackOduvanchik/sclyp-mcp
claude plugin install sclyp@sclyp
```

Start a new session.

Then ask the agent to call `get_status`. An answer with the Sclyp version means that the connection works.

## What it runs, reads and sends

- It starts one local process, `node server/server.mjs`. The server has no npm dependencies and downloads nothing.
- It connects only to the Sclyp app on `127.0.0.1`. The app writes the port and a one-run access key to a session file in its own data folder, and the server reads that file.
- With the app closed, it can read your saved Sclyp recipes and the record of the last app update from the app's data folder. It never writes there.
- The publishing tools prepare drafts inside Sclyp. In Sclyp 0.5.115 you cannot sign in to YouTube, TikTok or Instagram, so nothing is uploaded.
- Two checks, `audit_speech_cuts` and `find_screen_activity`, decode the files you name with FFmpeg on your computer. Install FFmpeg on `PATH` or set `SCLYP_FFMPEG` to its full path.
- Your agent receives the project details, transcripts and frames that it asks for, and may send them to its AI service.
- `send_support_report` sends a message, and diagnostics if requested, to Sclyp support through the app.
- Every screen recording needs your approval in Sclyp.

Support: support@mail.sclyp.app. Documentation: https://sclyp.app/mcp/
