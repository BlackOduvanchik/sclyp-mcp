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

## Sclyp 0.5.120

Ask “Show me the first five seconds with sound” or “Compare these two Reels cuts.” With `preview_video`, Sclyp renders a local MP4 for each cut. Your agent can show the videos in chat if the client supports playback, or link to the files. The edit stays unchanged. Nothing is uploaded.

Ask for an MP4 around 25 MB or choose a video bitrate. For Reels, the size applies to each file. The estimate includes audio. Check the actual size before sharing because an export can exceed the target.

To add a recipe, ask the agent to install a specific item from the shop. Sclyp needs an open editor and a paid plan or an eligible promotion. It checks for an existing or likely copy before creating a local draft. Ask explicitly if you want another copy. A bookmark alone does not install a recipe.

In **Video → Agent**, choose the channels your agent can compare. Ask which clips gained views this week or where viewers left a YouTube video, if retention data is available. Allow edits separately for local notes and CSV or JSON exports. Media access controls covers and verified video frames. You can also ask for a recipe by creator or rating and try an installed recipe without changing your timeline.

Review transfers in Sclyp by default. You can let the agent queue an exact upload you request without another confirmation. This needs a separate permission for each service and a draft the agent prepared from a shared MP4 for one channel. Each switch is off by default. A draft or queue entry alone cannot confirm delivery.

- **YouTube** uploads require an invitation. You can also approve a specific series in advance. Without access, upload an exported MP4 in YouTube Studio.
- For **Instagram Reels**, join the closed Instagram beta and accept the Meta invitation for a professional account. Keep Sclyp open and your computer awake and online for scheduled uploads.
- **TikTok Inbox** transfers only the video. Finish the post in TikTok on your phone. Direct Post requires separate access and your review.

[Инструкция на русском](https://sclyp.app/ru/docs/publishing/) · [Інструкція українською](https://sclyp.app/uk/docs/publishing/)

## What it runs, reads and sends

- It starts one local process, `node server/server.mjs`. The server has no npm dependencies and downloads nothing.
- It connects only to the Sclyp app on `127.0.0.1`. The app writes the port and a one-run access key to a session file in its own data folder, and the server reads that file.
- With the app closed, it can read your saved Sclyp recipes and the record of the last app update from the app's data folder. It never writes there.
- The app contacts the relevant services when you or an authorized agent request analytics, look up community recipes or start an upload.
- Two checks, `audit_speech_cuts` and `find_screen_activity`, decode the files you name with FFmpeg on your computer. Install FFmpeg on `PATH` or set `SCLYP_FFMPEG` to its full path.
- Your agent receives the project details, transcripts, frames and authorized analytics it asks for, and may send them to its AI service.
- `send_support_report` sends a message, and diagnostics if requested, to Sclyp support through the app.
- Every screen recording needs your approval in Sclyp.

Support: support@mail.sclyp.app. Documentation: https://sclyp.app/mcp/
