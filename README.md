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

This server offers 266 tools. The plugin installed from Sclyp also offers `start_sclyp` when app launch is configured.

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
| Recipe shop | Finds recipes, checks for local copies and installs a recipe you request | `recipe_shop_search`, `recipe_shop_get`, `recipe_shop_install` |
| Analytics | Compares videos and recipes on the channels you choose | `query_video_analytics`, `get_video_performance`, `get_recipe_performance` |
| Evidence and notes | Checks a frame and adds a local note with the required permissions | `read_video_evidence`, `add_video_note` |
| Review and export | Looks at frames, exports an MP4 and checks the file | `capture_frame`, `export_video`, `qa_file` |

## Sclyp 0.5.120

Ask “Show me the first five seconds with sound” or “Compare these two Reels cuts.” With `preview_video`, Sclyp renders a local MP4 for each cut. Your agent can show the videos in chat if the client supports playback, or link to the files. The edit stays unchanged. Nothing is uploaded.

Ask for an MP4 around 25 MB or choose a video bitrate. For Reels, the size applies to each file. The estimate includes audio. Check the actual size before sharing because an export can exceed the target.

To add a recipe, ask the agent to install a specific item from the shop. Sclyp needs an open editor and a paid plan or an eligible promotion. It checks for an existing or likely copy before creating a local draft. Ask explicitly if you want another copy. A bookmark alone does not install a recipe.

### Video analytics and publishing

Open **Video → Agent** to choose channels, folders and permissions. Start with a question like “Which of my last five Shorts held viewers longest? Show where the audience dropped off, and tell me which videos have no retention data.”

- **Analytics.** Give the agent access to the channels you want to compare. Keep YouTube figures separate from other platforms. It can check when the figures were collected, compare videos and editing recipes, and request a refresh where the provider allows it. YouTube retention depends on the data available for each video. Missing data stays separate from zero.
- **Notes, files and frames.** Allow analytics edits separately to add local notes, rename a video in reports or export matching rows to CSV or JSON. Media access lets the agent inspect a cover or a frame from a verified export. These local changes leave the published post alone.
- **Recipe shop.** Ask for a vertical interview recipe by topic, creator or rating. The agent can test an installed recipe on a timeline without changing the project, or prepare a listing for you to review.

### Who sends the video?

By default the agent can prepare drafts with your permission, and you review delivery in Sclyp. A calendar date alone never sends a file. For an upload you request, you can separately let the agent queue its own single-channel draft from a shared MP4 folder without another confirmation. Each destination has its own switch, off by default. A queued transfer still needs a delivery check.

- **YouTube** uploads and scheduling require a Sclyp invitation and a connected channel. You can also authorize a specific series in advance. Without access, upload the exported MP4 yourself in YouTube Studio.
- **Instagram Reels** requires access to the closed Instagram beta and a separate Meta invitation for a Creator or Business profile. Keep Sclyp open and your computer awake and online for a scheduled upload. A Trial Reel needs an eligible profile.
- **TikTok Inbox** transfers the video only. [Finish the post in TikTok](https://sclyp.app/tiktok/) on your phone. Direct Post requires separate access and your review.

See the [publishing guide](https://sclyp.app/docs/publishing/) for platform availability. Update Sclyp and the plugin together, start a new local session and check `get_status`.

### По-русски

Попросите агента экспортировать MP4 размером около 25 МБ или задайте битрейт видео. Для Reels размер указывается на каждый файл с учётом звука. Перед отправкой проверьте размер готового файла. Он может оказаться больше заданного.

Чтобы установить рецепт из магазина, укажите агенту конкретный рецепт. Для этого нужен открытый редактор и доступ по подписке или подходящей акции. Перед созданием локального черновика Sclyp проверит, есть ли уже такая или похожая копия. Если нужна ещё одна, попросите об этом отдельно.

Для [подключения ChatGPT](https://sclyp.app/ru/plugins/chatgpt/) на компьютере выберите Codex в разделе «Плагины Sclyp». [Отслеживание объектов](https://sclyp.app/ru/features/tracking/) позволяет закрепить подпись на движущемся предмете.

Попросите агента показать первые пять секунд монтажа со звуком или сравнить две версии Reels. Команда `preview_video` сохранит отдельный MP4 для каждой версии на вашем компьютере. Агент покажет видео в чате, если клиент поддерживает воспроизведение, или даст ссылки на файлы.

В Sclyp 0.5.120 откройте «Видео → Агент» и выберите каналы для сравнения. Например, попросите найти самый резкий спад на графике удержания зрителей в YouTube. Если данных об удержании нет, агент сообщит об этом. Для просмотра кадров и для работы с заметками и выгрузками нужны отдельные разрешения. В магазине можно подобрать рецепт монтажа по автору и оценкам.

[Отправку видео](https://sclyp.app/ru/docs/publishing/) по умолчанию подтверждаете вы. Вы можете отдельно разрешить агенту отправлять видео по вашей просьбе без повторного подтверждения. Для этого агент должен сам создать черновик для одного канала из MP4 в общей папке. Для YouTube и закрытой бета-версии Instagram нужны отдельные приглашения. Для Instagram также примите приглашение от Meta. Без доступа к YouTube загрузите MP4 через YouTube Studio. Для отправки Reels по расписанию оставьте Sclyp открытым, а компьютер включённым и подключённым к интернету. Через TikTok Inbox передаётся только видео. Завершите публикацию в TikTok на телефоне.

### Українською

Попросіть агента експортувати MP4 розміром близько 25 МБ або задайте бітрейт відео. Для Reels розмір вказують для кожного файлу з урахуванням звуку. Перед надсиланням перевірте розмір готового файлу. Він може перевищити заданий.

Щоб установити рецепт із магазину, вкажіть агенту конкретний рецепт. Для цього потрібен відкритий редактор і доступ за передплатою або відповідною акцією. Перед створенням локальної чернетки Sclyp перевірить, чи вже є така або схожа копія. Якщо потрібна ще одна, попросіть про це окремо.

Щоб [підключити ChatGPT](https://sclyp.app/uk/plugins/chatgpt/) на комп’ютері, виберіть Codex у розділі «Плагіни Sclyp». [Відстеження об’єктів](https://sclyp.app/uk/features/tracking/) дає змогу прикріпити підпис до рухомого об’єкта.

Попросіть агента показати перші п’ять секунд монтажу зі звуком або порівняти дві версії Reels. Команда `preview_video` збереже окремий MP4 для кожної версії на вашому комп’ютері. Агент покаже відео в чаті, якщо клієнт підтримує відтворення, або надасть посилання на файли.

У Sclyp 0.5.120 відкрийте «Відео → Агент» і виберіть канали для порівняння. Наприклад, попросіть знайти найбільший спад на графіку утримання аудиторії в YouTube. Якщо даних про утримання аудиторії немає, агент повідомить про це. Для перегляду кадрів і для роботи з нотатками та експортом даних потрібні окремі дозволи. У магазині можна підібрати рецепт монтажу за автором і оцінками.

За замовчуванням ви підтверджуєте [надсилання відео](https://sclyp.app/uk/docs/publishing/). Можна окремо дозволити агенту надсилати відео на ваше прохання без повторного підтвердження. Для цього агент має сам створити чернетку для одного каналу з файлу MP4 у спільній папці. Для YouTube і закритої бета-версії Instagram потрібні окремі запрошення. Для Instagram також прийміть запрошення від Meta. Без доступу до YouTube завантажте MP4 через YouTube Studio. Щоб надіслати Reels за розкладом, залиште Sclyp відкритим, а комп’ютер увімкненим і підключеним до інтернету. Через TikTok Inbox передається лише відео. Завершіть публікацію в TikTok на телефоні.

## What stays on your computer

- Editing, transcription, tracking and export run locally in Sclyp. Some features download a model first. When you or an authorized agent start an upload, the platform receives the selected video. For trial Reels, Sclyp temporarily stages the file as described in the [Instagram privacy notice](https://sclyp.app/privacy/#instagram).
- The server talks only to the Sclyp app on `127.0.0.1`. Sclyp contacts the selected platforms for authorized uploads and analytics requests.
- Your agent receives the project details, transcripts, frames and authorized analytics it asks for, and may send them to its AI service. How that service keeps them depends on your account there.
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
