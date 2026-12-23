---
name: sclyp-record
description: Record a screen, an app demonstration or a product walkthrough with Sclyp in normal or presentation mode, with local consent.
---

Use the Sclyp tools provided by this plugin for the entire task. A separate manual Sclyp server has its own project selection and cannot resume this connection's recording. If the connection changes, verify get_status and the target project before editing.

- Confirm what to capture, the intended recording mode and whether microphone, system audio or camera should be included. Leave optional sources off unless requested. Use get_status first. If the user requested a launch and allowed it, call start_sclyp when this connection offers it.
- Call recording_prepare with the requested scope and mode using the installed tool schema. Immediately call recording_start with the returned requestId to open the consent prompt. Waiting for approval before recording_start would leave the user without a prompt.
- Let the user review the source and permissions in Sclyp. Use recording_status to distinguish waiting, approval, cancellation and recording. Do not automate the prompt, dismiss a refusal, or record a different source. Wait for actual recording before starting the demonstration. Only interact with other apps as the user requested. Pause before private details appear.
- Keep the same request or recording identity. Use recording_pause, recording_resume and recording_mark as needed. Use recording_cancel_request for a pending request, recording_stop for a running recording. Never discard an existing take implicitly.
- Check recording_status through finalization and use recording_result to locate the saved output. Report the result and any omissions. For subsequent editing, use the resulting project or take explicitly.
