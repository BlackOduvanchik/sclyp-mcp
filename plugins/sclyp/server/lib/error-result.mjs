import { randomBytes } from "node:crypto";
import { BridgeError } from "../bridge-client.mjs";
import { CATALOG_HINT } from "./catalog.generated.mjs";
import { ACTIONS, ALIASES, BUCKETS, CODE, COMMANDS, ENUMS, ERRORS, ERROR_CLASSES, LEGACY, REF, RETRIES, SCOPES, SEVERITIES, STRUCTS } from "./errors.generated.mjs";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const id = value => typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(value);
const place = /^[A-Za-z]{1,40}(?:\[(?:\*|\d{1,6})\])*(?:\.[A-Za-z]{1,40}(?:\[(?:\*|\d{1,6})\])*)*$/;
const known = code => typeof code === "string" && (Object.hasOwn(ERRORS, code) || Object.hasOwn(LEGACY, code));
const canonical = code => typeof code === "string" && Object.hasOwn(ALIASES, code) ? ALIASES[code] : code;
const reference = () => Array.from(randomBytes(6), byte => "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[byte & 31]).join("");
const line = (value, max) => typeof value === "string" && value.trim() && value.length <= max &&
  !/[\\/\p{Cc}\p{Cf}]|%2f|%5c|\bos error\b|\bError:|@|\b(?:bearer|token|password|secret)\b|[a-f0-9]{48}/iu.test(value);

function field(type, value) {
  if (type === "count") return count(value) ? value : undefined;
  if (type === "int") return Number.isSafeInteger(value) ? value : undefined;
  if (type === "code") return known(canonical(value)) ? canonical(value) : undefined;
  if (type === "command") return COMMANDS.includes(value) ? value : undefined;
  if (type === "place") return typeof value === "string" && value.length <= 400 && place.test(value) ? value : undefined;
  if (type.startsWith("list:")) {
    if (!Array.isArray(value)) return;
    const items = value.slice(0, 32).map(v => field(type.slice(5), v)).filter(v => v !== undefined);
    return items.length ? items : undefined;
  }
  if (type.startsWith("struct:")) return project(STRUCTS[type.slice(7)], value);
  if (type === "id" || type.startsWith("id:")) return id(value) ? value : undefined;
  const options = type.startsWith("enum:") ? ENUMS[type.slice(5)] :
    ({ duration_bucket: BUCKETS.duration, bytes_bucket: BUCKETS.bytes, os_kind: BUCKETS.osKind })[type];
  return options?.includes(value) ? value : undefined;
}

function project(fields, input) {
  if (!fields || !record(input)) return;
  const params = {};
  for (const [key, type] of Object.entries(fields)) {
    const name = key.replace(/\?$/, "");
    const value = field(type, input[name]);
    if (value !== undefined) params[name] = value;
  }
  return Object.keys(params).length ? params : undefined;
}

function receipt(code, row, message) {
  if (!row.v && typeof message === "string" && message.length <= 4000 && message.includes("\n")) {
    try {
      const old = JSON.parse(message.slice(message.indexOf("\n") + 1));
      if (old?.code === code) row = old;
    } catch {  }
  }
  const facts = {};
  if (code === "OPERATION_ALREADY_APPLIED" || (row.v === 1 && row.mutation === "applied")) {
    const seq = row.seq ?? row.params?.seq;
    if (count(seq)) facts.seq = seq;
  }
  if (code === "REVIEW_SHEET_STALE") {
    if (id(row.documentId)) facts.documentId = row.documentId;
    for (const key of ["revision", "currentRevision"]) if (count(row[key])) facts[key] = row[key];
  }
  if (count(row.commandIndex) && (row.v === 1 || ["COMMAND_REJECTED", "INVALID_REQUEST", "LOCKED"].includes(code))) {
    facts.commandIndex = row.commandIndex;
    if (id(row.command)) facts.command = row.command;
    if (Array.isArray(row.issues)) facts.issues = row.issues.slice(0, 3).filter(item => id(item?.rule)).map(({ rule, subject }) => ({
      rule, subject: Object.fromEntries(["kind", "assetId", "trackId", "clipId", "effectId", "transitionId"].filter(k => id(subject?.[k])).map(k => [k, subject[k]])),
    }));
  }
  return facts;
}

function envelope(error, localText) {
  const incoming = error instanceof BridgeError ? error : new BridgeError("INTERNAL");
  const row = record(incoming.envelope) ? incoming.envelope : {};
  const name = canonical(incoming.code);
  const code = typeof name === "string" && CODE.test(name) ? name : "INTERNAL";
  const validRef = typeof row.ref === "string" && REF.test(row.ref);
  const complete = row.v === 1 && validRef && row.code === code && typeof row.class === "string" && Object.hasOwn(ERROR_CLASSES, row.class)
    && SEVERITIES.includes(row.severity) && SCOPES.includes(row.scope) && RETRIES.includes(row.retry)
    && ["unknown", "applied", "not_applied"].includes(row.mutation) && Array.isArray(row.actions)
    && line(row.text, 500) && (row.retry !== "after_ms" || (count(row.retryAfterMs) && row.retryAfterMs > 0 && row.retryAfterMs <= 86_400_000));
  const entry = ERRORS[code] ?? LEGACY[code];
  if (!entry && !complete && code !== "INTERNAL") return envelope(new BridgeError("INTERNAL"));
  const category = complete ? row.class : entry?.class ?? "internal";
  const meaning = ERRORS[code] ?? ERROR_CLASSES[category];
  const params = project(meaning.params, row.params);
  const facts = receipt(code, row, incoming.message);
  const applied = row.v === 1 && validRef && row.mutation === "applied" && count(facts.seq);
  const future = complete && !entry;
  const uncertain = code === "TIMEOUT" || code === "BRIDGE_DISCONNECTED";
  const mutation = applied || meaning.outcome === "done" ? "applied" : uncertain ? "unknown" :
    complete ? row.mutation : meaning.outcome === "not_done" ? "not_applied" : "unknown";
  const offered = complete ? row.retry : meaning.retry;
  const retry = mutation === "applied" ? "no" :
    mutation === "unknown" && meaning.outcome !== "repeat_safe" && ["same_request", "after_ms"].includes(offered)
      ? "after_action" : offered;
  const ids = meaning.actions ?? [];
  const actions = meaning.agentActions ? (applied ? [] : meaning.agentActions.map(key => ACTIONS[key]))
    : complete ? [...new Set(row.actions.slice(0, 16).map(a => a?.id))]
    .filter(key => typeof key === "string" && Object.hasOwn(ACTIONS, key) && (future || ids.includes(key))).map(key => ACTIONS[key])
    : ids.map(key => ACTIONS[key]);
  const text = localText?.slice(0, 500) ?? (complete ? row.text : meaning.text.replace(/\{(\w+)\}/g, (_, key) => String(params?.[key] ?? "…")).slice(0, 500));
  const causeCode = incoming.causeCode ?? (complete && !["UNSAVED_CHANGES", "UNAVAILABLE"].includes(code) && known(row.causeCode) ? row.causeCode : undefined);
  let hint = applied ? "Do not repeat this edit. Check the edit journal and get_state." :
    causeCode === "PROJECT_PATH_REQUIRED" ? "Use create_project for the first save of a blank montage or reels_create on a blank Reels workspace. Keep the current editor open." :
    !meaning.agentActions && complete && line(row.hint, 1000) ? row.hint : meaning.hint;
  if (complete && typeof row.hint === "string" && row.hint.endsWith(CATALOG_HINT) && !hint.endsWith(CATALOG_HINT)) {
    hint += " " + CATALOG_HINT;
  }
  return {
    v: 1, code, ref: validRef ? row.ref : reference(), class: category, scope: complete ? row.scope : entry?.scope ?? "app",
    severity: complete ? row.severity : meaning.severity, retry, ...(retry === "after_ms" && { retryAfterMs: complete ? row.retryAfterMs : meaning.retryAfterMs }),
    mutation, text, hint, actions, ...(params && { params }), ...(causeCode && { causeCode }), ...facts,
    ...(complete && line(row.detail, meaning.longDetail ? 2000 : 500) && { detail: row.detail }),
  };
}

function analyticsAdvice(error, readOnly) {
  const { code } = error;
  if (readOnly) error.mutation = "not_applied";
  if (code === "PUBLISH_UNCERTAIN") error.text = "Sclyp could not confirm the analytics result";
  if (error.mutation === "applied") {
    error.hint = "Do not repeat this local change. Inspect the current video and its revision.";
  } else if (code === "PUBLISH_PERMISSION" || code === "PUBLISH_SIGNED_OUT") {
    error.hint = code === "PUBLISH_PERMISSION"
      ? "Check analytics and channel access. Reading notes requires access to every channel for the video. For add_video_note, rename_analytics_video, dismiss_failed_publication, link_video_publication and export_video_analytics, also check analyticsEdit. Evidence requires mediaEvidence. Only the user can grant access in Video → Agent."
      : "Sign in to Sclyp and reconnect MCP after a sign-in change.";
    return "get_publication_access to check current permissions.";
  } else if (code === "PUBLISH_CONFLICT") {
    error.hint = "Read the latest video revisions, then check the grouping and the post status. Do not replay a stale change.";
  } else if (["PUBLISH_INVALID_MEDIA", "PUBLISH_FILE_CHANGED"].includes(code)) {
    error.hint = "Check the selected version and the export in Sclyp. Do not substitute a different cut.";
  } else if (["TIMEOUT", "BRIDGE_DISCONNECTED", "PUBLISH_CANCELLED", "PUBLISH_UNCERTAIN"].includes(code)) {
    if (!readOnly) {
      error.hint = "Check get_status.lateResults and get_video_performance before any retry. Reuse the same operationId only for identical arguments.";
    } else {
      if (code === "TIMEOUT" || code === "BRIDGE_DISCONNECTED") error.retry = "same_request";
      error.hint = "This call only reads local analytics. No measurement can be inferred from a failed read.";
      return "get_status to check connectivity before reading again.";
    }
  } else if (code.startsWith("PUBLISH_")) {
    error.hint = "Check the local video, channel, date range and access in Sclyp before repeating the call.";
    return "query_video_analytics to check the available records.";
  } else {
    return "get_status to check the desktop connection.";
  }
  return "get_video_performance to inspect the local video and revision.";
}

export function errorResult(failure, localText, { publication = false, readOnly = false, analytics = false, shopRead = false, delivery, recipeAdvice } = {}) {
  const error = envelope(failure, localText);
  const busyShop = shopRead && readOnly && error.code === "UNAVAILABLE" && error.mutation !== "applied";
  if (busyShop) {
    error.text = "The Recipe Shop is busy or took too long to answer.";
    error.hint = "Wait before repeating the shop read. This says nothing about installation or account access.";
    error.mutation = "not_applied";
    error.class = "busy";
    error.retry = "after_ms";
    error.retryAfterMs = 10_000;
    error.actions = [];
  }
  const analyticsNext = analytics && analyticsAdvice(error, readOnly);
  const checkDelivery = delivery && (error.mutation === "applied" ||
    ["TIMEOUT", "BRIDGE_DISCONNECTED", "PUBLISH_CANCELLED", "PUBLISH_UNCERTAIN"].includes(error.code));
  const unanswered = readOnly && !publication && (error.code === "TIMEOUT" || error.code === "BRIDGE_DISCONNECTED");
  if (unanswered) {
    error.mutation = "not_applied";
    error.retry = "same_request";
    error.hint = "This tool only reads, so nothing was changed. Repeat the call. If it runs out of time again, ask for less at once: a shorter range, one clip or a smaller limit.";
  } else if (publication && !analytics) {
    if (checkDelivery) {
      error.hint = "Check get_status.lateResults and get_publication_status for this draft. Never repeat an uncertain upload.";
    } else if (delivery && error.code === "PUBLISH_PERMISSION") {
      error.hint = "Check get_publication_access for agentEnabled, prepare, details, " + delivery.grant + " and access to the folder and channel. Only the owner can grant access in Video → Agent.";
    } else if (error.mutation === "applied") {
      error.hint = "Do not repeat this action. Check list_publications and get_publication_status.";
    } else if (error.code === "PUBLISH_PERMISSION") {
      error.hint = "Use get_publication_access. If asked, use request_publication_access to open Video → Agent (Видео → Агент) for the user. Only the user can grant access to channels, folders or details.";
    } else if (error.code === "PUBLISH_SIGNED_OUT") {
      error.hint = "Sign in to Sclyp. After a sign-in change reconnect MCP and check get_publication_access.";
    } else if (error.code === "PUBLISH_INVALID_MEDIA") {
      error.hint = "Choose an MP4 from list_publication_files or a verified MP4 export from the selected editor.";
    } else if (error.code === "PUBLISH_CANCELLED" || error.code === "PUBLISH_UNCERTAIN") {
      error.hint = "Some drafts may already exist. Check list_publications and get_publication_status before any retry. Never assume an upload failed.";
    } else if (error.code.startsWith("PUBLISH_")) {
      error.hint = error.hint.replace(/^Use get_status to confirm the active editor session\. /, "");
    } else if (["TIMEOUT", "BRIDGE_DISCONNECTED"].includes(error.code)) {
      error.hint = "Inspect get_status.lateResults, list_publications and get_publication_status before any retry. Never assume an upload failed.";
    }
  }
  const media = !publication && error.code === "UNAVAILABLE" && ["MEDIA_OFFLINE", "MEDIA_RESOURCE_UNAVAILABLE"].includes(error.params?.mediaCode)
    ? error.params.mediaCode : undefined;
  if (media === "MEDIA_OFFLINE" && error.code === "UNAVAILABLE") {
    error.retry = "after_action";
    error.text = "Media files of the timeline are missing, changed or not accessible";
    error.hint = "Nothing was exported. Ask the user for the original files, then use import_media of each with place none: the asset keeps its id. Then repeat the call.";
  }
  if (recipeAdvice) Object.assign(error, recipeAdvice);
  const { code, retry, retryAfterMs, ref, mutation, hint, causeCode, actions } = error;
  const next = recipeAdvice ? recipeAdvice.hint : analyticsNext ? analyticsNext :
    checkDelivery ? "get_publication_status to check this " + delivery.label + " delivery." :
    publication && (mutation === "applied" || ["PUBLISH_CANCELLED", "PUBLISH_UNCERTAIN"].includes(code))
    ? "list_publications to check the calendar." :
    publication && code === "PUBLISH_PERMISSION" ? "get_publication_access to check current permissions." :
    publication && ["TIMEOUT", "BRIDGE_DISCONNECTED"].includes(code) ? "get_status to check lateResults." :
    mutation === "applied" ? "get_state to check the applied edit. Do not repeat it." :
    ERRORS[code]?.scope === "account" && ERRORS[code].agentActions ? "account_status to check access and the available action." :
    busyShop ? "Repeat this shop read once after the delay. If it fails again, keep the reference." :
    unanswered ? "get_status to check that the editor answers, then this call again." :
    media === "MEDIA_OFFLINE" ? "list_assets for the names and reasons of these assets (offlineReason)." :
    media === "MEDIA_RESOURCE_UNAVAILABLE" ? "list_assets to identify the source. Check access to the original file in the editor." :
    code === "TIMEOUT" || code === "BRIDGE_DISCONNECTED" ? "get_state to check the outcome before repeating anything." :
    code === "UNSAVED_CHANGES" ? "get_state to check the current project. Keep it open until saving succeeds." :
    code === "COMMAND_REJECTED" ? "read_timeline to inspect the affected clips." :
    code === "REVISION_CONFLICT" ? "get_state to read the new revision." :
    code === "INVALID_ARGUMENTS" ? "tools/list to check the tool schema." :
    code === "AUDIO_EFFECT_BYPASSED" ? "diagnose to identify the affected clip." : "get_status to check the current state.";
  const offline = media ? [["missing", "missingAssets"], ["changed", "changedAssets"], ["no access", "deniedAssets"],
    ["available again (reopen the project)", "availableAssets"]]
    .flatMap(([why, key]) => error.params[key]?.length ? [why + " " + error.params[key].join(", ")] : []) : [];
  const consent = actions.some(a => a.consent === "ask") ? " Ask for permission before any action marked ask." : "";
  const reason = causeCode ?? media;
  const rules = Array.isArray(error.issues) ? error.issues.map(issue => issue.rule).filter(Boolean) : [];
  const first = code + ": " + error.text + (reason ? " (" + reason + ")" : "") + (offline.length ? "\nAssets: " + offline.join("; ") : "") +
    (rules.length ? "\nRefused by: " + rules.join(", ") : "") +
    "\nHint: " + hint + "\nNext: " + next + consent + "\nretry: " + retry + (retryAfterMs ? " (" + retryAfterMs + " ms)" : "") +
    ", ref: " + ref + ", mutation: " + mutation;
  let second = JSON.stringify({ error });
  for (const key of ["params", "issues", "detail", "hint"]) {
    if (first.length + second.length < 8000) break;
    delete error[key];
    second = JSON.stringify({ error });
  }
  return { isError: true, content: [{ type: "text", text: first }, { type: "text", text: second }] };
}

export function jobReceipt(value) {
  if (!record(value)) return value;
  const result = { ...value };
  const safe = row => {
    const source = record(row) ? row : { code: typeof row === "string" ? row.split(":", 1)[0] : "INTERNAL" };
    const code = known(canonical(source.code)) || (record(row) && typeof source.code === "string" && CODE.test(source.code)) ? source.code : "INTERNAL";
    const item = envelope(new BridgeError(code, undefined, undefined, { ...source, v: 1 }));
    item.actions = item.actions.map(action => action.tool === "problem_action" ? { id: action.id, consent: action.consent } : action);
    if (typeof source.resumable === "boolean") item.resumable = source.resumable;
    if (["prepare", "audio", "decode", "picture", "encode", "verify", "join", "publish"].includes(source.stage) &&
        [source.segment, source.frame, source.timeUs].every(count)) {
      item.stage = source.stage;
      for (const key of ["segment", "frame", "timeUs"]) item[key] = source[key];
      for (const key of ["clipIds", "assetIds"]) if (Array.isArray(source[key])) item[key] = source[key].filter(id);
      if (Array.isArray(source.rungsTried)) item.rungsTried = source.rungsTried.filter(r => ["gpuNative", "gpuSafeIo", "software", "compatible"].includes(r));
    }
    return item;
  };
  if (value.failure || value.error || value.errorCode) {
    const failure = safe(value.failure ?? value.errorCode ?? value.error);
    result.failure = failure;
    result.error = failure.code + ": " + failure.text;
    result.errorCode = failure.code;
  }
  if (value.warning || value.warnings || value.warningCodes) {
    const warnings = Array.isArray(value.warnings) ? value.warnings : Array.isArray(value.warningCodes) ? value.warningCodes : [value.warning];
    result.warnings = warnings.map(safe);
    result.warningCodes = result.warnings.map(w => w.code);
    result.warning = result.warnings.map(w => w.code + ": " + w.text).join("; ");
  }
  if (Array.isArray(value.result?.files)) result.result = { ...value.result, files: value.result.files.map(jobReceipt) };
  return result;
}
