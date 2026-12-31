# Changelog

The version follows the Sclyp app release that the plugin was taken from.

## 0.5.120

Ask “Show me the first five seconds with sound” or “Compare these two Reels cuts.” With `preview_video`, Sclyp renders a local MP4 for each cut. Your agent can show the videos in chat if the client supports playback, or link to the files. The edit stays unchanged. Nothing is uploaded.

Update Sclyp and the plugin together. Start a new session and call `get_status`. The standalone server now offers 266 tools.

## 0.5.119

The public server offers 265 tools. Update Sclyp and the plugin together, start a new local session and call `get_status`.

- **MP4 export.** `export_video` and `reels_export_moments` accept either `videoBitrateKbps` or `targetSizeMb`. The size is an estimate in decimal MB including audio, per output file. Check `outputBytes`, `videoBitrateMeasuredKbps` and warnings before delivery. Sclyp keeps valid files that exceed the target.
- **Frame rate and Reels.** When you omit `fps`, `export_video` rounds the active sequence rate to the nearest whole fps. GIF stays capped at 30 fps. Reels rounds each moment’s frame rate to a whole number and uses even frame dimensions. After a partial batch, check `result.files` and retry only the missing `momentIds` with a new `operationId`.
- **Recipe shop.** `recipe_shop_get` lists matching local copies in `installation.copies`. Check installation separately from bookmarks. When the user requests a specific recipe, call `recipe_shop_install` with its `id` and their exact words in `quote`. Installation requires an editor and paid or eligible promotional access. Sclyp creates a local draft or returns an existing or likely match. Set `separateCopy:true` only if the user asks for another copy. Sclyp checks translated titles for four older built-in recipes and treats these matches as likely copies.
- **Video analytics.** On authorized channels, `query_video_analytics` summarizes watch metrics for each post. Use `get_video_performance` to inspect YouTube retention points, drops and gaps for the selected dates. A fallback `watch.lastCurve` has its own dates. Instagram watch times and skip rate are lifetime figures. Check missing-data reasons and `retryAt` before requesting a refresh.
- **Media imports.** `import_media` warns when native-size placement crops the picture. Pass `fit:"contain"` with `place:"append"` or `place:"at"` to fit the frame. A confirmed unreadable file stops the batch before any timeline edit.
- **Captions and layout.** Caption creation reports `overlappingCaptionTrackIds` and `possibleCredits` for review. Existing tracks remain in place. Check `coverage.skippedChecks` in `audit_layout` for constraints the audit could not verify.
- **Motion templates.** Call `motion_list_templates` with `detail:"summary"` for a compact catalog, then pass a `templateId` to inspect its parameters. Calling without arguments still returns the full catalog.
- **Error handling.** A refusal before an edit can include `mutation:"not_applied"`. If delivery is uncertain, inspect the current state before retrying. On Windows, plugin setup can again start from Sclyp settings.

## 0.5.118

The public server offers 264 tools, up from 242. Update Sclyp and the plugin together, start a new local session and check `get_status`.

- Compare videos and editing recipes across channels you authorize. Check data freshness, request available YouTube retention, inspect a cover or verified frame, add a local note and export matching rows as CSV or JSON. Media and editing permissions are separate.
- Find recipes by creator, topic or rating. Try an installed recipe without editing the timeline and prepare a listing for review in Sclyp.
- YouTube and Instagram access use separate invitations. Review drafts by default or enable an independent permission for each destination to let the agent queue a specific shared-folder upload you request. TikTok Inbox transfers only the video. Finish the post in TikTok.

## 0.5.117

- Updated to the server from Sclyp 0.5.117. The public server exposes 242 tools. Publishing access now distinguishes pending Instagram checks from temporary unavailability.
- Documented installation from Sclyp for ChatGPT desktop with Codex, object tracking and platform-specific publishing. The agent prepares drafts and the owner confirms delivery. The closed Instagram beta supports scheduled Reels. TikTok Inbox posts are finished on the phone. YouTube uses manual upload.

## 0.5.115

- Taken from the MCP server shipped with Sclyp 0.5.115. The server now offers 242 tools instead of 207.
- New tools save a project under another name, control a running recording, check the account and app updates, explain what went wrong after an edit, undo one chosen edit, measure sound and check the layout.
- New tools prepare video drafts and read the publishing calendar. Signing in to YouTube, TikTok and Instagram is not available in Sclyp 0.5.115, so nothing is uploaded: export an MP4 and upload it yourself.
- Errors now come with a code, the cause and the next step.
- On a Mac, Sclyp 0.5.115 needs macOS 15 or later.

## 0.5.114

- First public version of the plugin, from the MCP server shipped with Sclyp 0.5.114.
