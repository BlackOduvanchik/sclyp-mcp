# Sclyp plugin

Use [Sclyp](https://sclyp.app/) to record a screen, edit a timeline, add captions and graphics, use [object tracking](https://sclyp.app/features/tracking/), export MP4s and [prepare posts](https://sclyp.app/docs/publishing/) on Windows or Mac.

## Connect from Sclyp

1. Open the [Sclyp desktop app](https://sclyp.app/downloads/) and your agent on the same computer. See [plans and trial access](https://sclyp.app/pricing/).
2. For [ChatGPT desktop](https://sclyp.app/plugins/chatgpt/), open **Settings → Application settings → Sclyp plugins → Codex** in Sclyp. Review any permissions and confirm the plugin if prompted. Use your existing ChatGPT account. Claude is optional.
3. Start a local Codex chat on This computer and ask it to call `get_status`. A reply with the Sclyp version confirms that the app is reachable. A browser tab cannot start this local server.

For [other clients](https://sclyp.app/plugins/), choose the matching connection in Sclyp. Use one server per client.

## Install the repository plugin in Claude Code

The command-line setup below needs Claude Code, Node.js 22 or later and MCP control enabled in Sclyp.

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
- Publishing permissions are separate. In Sclyp 0.5.117 the agent can draft posts for review. You approve delivery in Sclyp. The closed Instagram beta supports immediate and scheduled Reels with an invited account. Keep Sclyp open and online at the scheduled time. Finish TikTok Inbox drafts on your phone. Upload exported MP4s to YouTube Studio yourself.
- Two checks, `audit_speech_cuts` and `find_screen_activity`, decode the files you name with FFmpeg on your computer. Install FFmpeg on `PATH` or set `SCLYP_FFMPEG` to its full path.
- Your agent receives the project details, transcripts and frames that it asks for, and may send them to its AI service.
- `send_support_report` sends a message, and diagnostics if requested, to Sclyp support through the app.
- Every screen recording needs your approval in Sclyp.

Support: support@mail.sclyp.app. Documentation: https://sclyp.app/mcp/
