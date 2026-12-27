# Sclyp MCP

[Sclyp](https://sclyp.app/) is a desktop video editor and screen recorder for Windows and Mac. Edit on the timeline yourself or use **ChatGPT (Codex), Claude, Cursor or another local MCP client**. You can cut a stream into vertical clips, transcribe speech, add captions, use [object tracking](https://sclyp.app/features/tracking/) to pin graphics to a moving subject, mix audio, export MP4s and [plan publishing](https://sclyp.app/docs/publishing/).

## Connect your existing chat app

1. [Install Sclyp](https://sclyp.app/downloads/) for Windows x64 or macOS 15+ on Apple silicon. On Mac, drag Sclyp into Applications. Open Sclyp and your agent on the same computer under the same user account.
2. In Sclyp, open **Settings → Application settings → Sclyp plugins**. For [ChatGPT desktop](https://sclyp.app/plugins/chatgpt/), choose **Codex**. If asked, review permissions, enable MCP control and confirm installation on the plugin page.
3. Open a new local Codex chat on **This computer**. Ask it to call `get_status` and report the Sclyp version. A project is optional for this check.

With [ChatGPT Plus](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan), use your existing account within your plan limits. You can skip Claude, GitHub and terminal setup. A browser chat cannot start this local plugin. A public directory search can miss plugins installed from the app. [Sclyp access and trial eligibility](https://sclyp.app/pricing/) are separate.

For [Claude Code](https://sclyp.app/plugins/claude-code/), use its own button. Under **Other client**, you can create a [Claude Desktop extension](https://sclyp.app/plugins/claude-desktop/) or copy the local adapter path for [Cursor](https://sclyp.app/plugins/cursor/). See [all client guides](https://sclyp.app/plugins/).

## Install from this repository

This repository contains the local MCP server and plugins. The editor is a separate download. Choose one connection per client. Each server keeps its own project selection. For the command-line and manual setups below, use [Node.js](https://nodejs.org/) 22 or later. The Claude Desktop bundle uses its own runtime.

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

On Windows, write the absolute path with forward slashes. Other MCP clients that start a local server over STDIO take the same command and argument in their own settings.

### Check the connection

Ask your agent to call `get_status` and tell you the Sclyp version. If it cannot connect, check that Sclyp is running and MCP control is enabled. If you need installation help, a local agent with computer access can offer to help and wait for your approval. [Setup and troubleshooting](https://sclyp.app/desktop/).

## Tools

This server offers 242 tools. The plugin installed from Sclyp also has an app launcher. Here are some of the most useful tools.

| Group | What the agent does | Examples |
| --- | --- | --- |
| Project | Checks the connection, opens a project, works in the background | `get_status`, `open_project`, `background_status` |
| Timeline | Reads tracks, cuts and moves clips, undoes edits | `read_timeline`, `split_at`, `apply_commands`, `undo` |
| Speech | Transcribes, finds phrases, pauses and false starts | `transcribe`, `search_transcript`, `find_pauses` |
| Captions | Creates and styles captions | `reels_captions_create`, `reels_captions_style` |
| Object tracking | Tracks faces, hands, poses, people and recognized objects. Follows a subject with the crop or a graphic | `track_clip`, `auto_reframe`, `place_tracked_graphic` |
| Masks and blur | Covers a moving target or blurs a fixed region | `cover_add`, `set_region_blur` |
| Graphics and sound | Adds animated titles and sound effects, lowers music under speech | `motion_create`, `sfx_place`, `duck_music` |
| Recipes | Reads your saved editing rules and applies them | `recipes_list`, `recipe_read`, `recipe_plan` |
| Screen recording | Asks to record; you approve and pick the source in Sclyp | `recording_start`, `recording_result` |
| Problems and undo | Explains a failed step and undoes one chosen edit | `diagnose`, `problem_action`, `read_journal`, `revert_edit` |
| Drafts and calendar | Checks which platforms and folders are available, prepares drafts and opens a review in Sclyp | `get_publication_access`, `prepare_publication`, `list_publications`, `request_publication_review` |
| Review and export | Looks at frames, exports an MP4 and checks the file | `capture_frame`, `export_video`, `qa_file` |

## Publishing in Sclyp 0.5.117

The desktop app handles uploads. The agent can prepare drafts with your permission. You review the account and confirm each transfer in Sclyp. A date in the calendar alone never sends a video.

- **Instagram Reels** supports scheduled publishing in the closed Instagram beta. Access requires a verified Sclyp email with beta access and a separate Meta invitation for a Creator or Business profile. Confirm the Reel now or schedule its upload. Keep Sclyp open and your computer awake and online. Instagram still needs time to process the video.
- **TikTok Inbox** receives the video after you confirm. [Finish posting in TikTok](https://sclyp.app/tiktok/) on your phone.
- **YouTube Shorts** requires a manual upload through YouTube Studio using your exported MP4.

See the [current publishing guide](https://sclyp.app/docs/publishing/) for availability and the steps in the app. Update the Sclyp app and this plugin together. A tool that is newer than your app reports an error.

### По-русски

Для [подключения ChatGPT](https://sclyp.app/ru/plugins/chatgpt/) на компьютере выберите Codex в разделе «Плагины Sclyp». Устанавливать Claude не нужно. [Отслеживание объектов](https://sclyp.app/ru/features/tracking/) помогает удерживать человека в кадре и привязывать графику к движущемуся предмету. [Автопостинг Instagram Reels](https://sclyp.app/ru/docs/publishing/) по расписанию доступен в закрытой бете. Публикацию в TikTok завершают на телефоне, а на YouTube ролик загружают через YouTube Studio.

### Українською

Щоб [підключити ChatGPT](https://sclyp.app/uk/plugins/chatgpt/) на комп’ютері, виберіть Codex у розділі «Плагіни Sclyp». Встановлювати Claude не потрібно. [Відстеження об’єктів](https://sclyp.app/uk/features/tracking/) допомагає тримати людину в кадрі й прив’язувати графіку до рухомого предмета. [Автопублікація Instagram Reels](https://sclyp.app/uk/docs/publishing/) за розкладом доступна в закритій бета-версії. Публікацію в TikTok завершують на телефоні, а на YouTube ролик завантажують через YouTube Studio.

## What stays on your computer

- Editing, transcription, tracking and export run locally in Sclyp. Some features download a model first. When you approve a social upload, the platform receives the selected video. For trial Reels, Sclyp temporarily stages the file as described in the [Instagram privacy notice](https://sclyp.app/privacy/#instagram).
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
