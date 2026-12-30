import { lstat, readFile, realpath } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { connect } from "node:net";
import { posix, win32 } from "node:path";
import { ERRORS, REF, RETRIES } from "./lib/errors.generated.mjs";
import { ADAPTER, CATALOG_HINT } from "./lib/catalog.generated.mjs";
import { readUpdateJournal, updateReply, updateReceipt } from "./lib/update-journal.mjs";
import { analyticsReply } from "./lib/video-analytics.mjs";

export const BRIDGE_PROTOCOL = 1;
const HELLO_TIMEOUT_MS = 5_000;
const DEFAULT_TIMEOUT_MS = 30_000;
const LOCAL_GRACE_MS = 5_000;
const MAX_LINE_CHARS = 64 * 1024 * 1024;

export class BridgeError extends Error {
  constructor(code, message, causeCode, detail) {
    super(typeof message === "string" && message.trim() ? message : "Sclyp rejected this request.");
    this.name = "BridgeError";
    this.code = code;
    if (detail) this.envelope = detail;
    if (((code === "UNAVAILABLE" || code === "UNSAVED_CHANGES") && causeCode === "PROJECT_PATH_REQUIRED") ||
        (code === "UNSAVED_CHANGES" && ["REELS_UPDATE_MissingOwners", "REELS_UPDATE_MONTAGE_STILL_MOUNTED", "NLE_UPDATE_REELS_STILL_MOUNTED"].includes(causeCode))) {
      this.causeCode = causeCode;
    }
  }
}

const publicationStatuses = new Map([
  ["publication.prepare", "draft"], ["publication.update", "draft"],
  ["publication.requestReview", "needs_user_action"], ["publication.discard", "discarded"],
  ["publication.prepareYouTubeTagUpdate", "needs_user_action"],
  ["publication.prepareYouTubeThumbnailUpdate", "needs_user_action"],
  ["publication.prepareYouTubeScheduleUpdate", "needs_user_action"],
]);
function boundedDetail(code, row) {
  if (row?.v !== 1 || row.code !== code || typeof row.ref !== "string" || !REF.test(row.ref)) return;
  const { ref, retry, retryAfterMs, mutation } = row;
  const { text, severity, scope, class: category } = ERRORS[code];
  if (!RETRIES.includes(retry) || !["unknown", "applied", "not_applied"].includes(mutation)
    || (retry === "after_ms" && (!Number.isSafeInteger(retryAfterMs) || retryAfterMs < 1 || retryAfterMs > 86_400_000))) return { ref };
  return { v: 1, code, ref, class: category, text, severity, scope, mutation, retry, actions: [],
    ...(retry === "after_ms" && { retryAfterMs }) };
}
function publicationFailure(code, detail) {
  if (typeof code === "string" && code.startsWith("PUBLISH_") && Object.hasOwn(ERRORS, code)) {
    return new BridgeError(code, ERRORS[code].hint, undefined, boundedDetail(code, detail));
  }
  if (["EDITOR_NOT_READY", "EDITOR_CRASHED", "EDITOR_UNRESPONSIVE", "BUSY"].includes(code)) {
    return new BridgeError(code, "Check the selected editor and try again when it is ready.");
  }
  if (["TIMEOUT", "BRIDGE_DISCONNECTED", "BRIDGE_UNAVAILABLE", "BACKGROUND_TARGET_LOST", "BACKGROUND_TAKEN_OVER",
    "EDITOR_DETACHED", "INVALID_REQUEST", "UNKNOWN_METHOD", "UNAVAILABLE"].includes(code)) {
    return new BridgeError(code, "Check the selected editor and publication queue before retrying.");
  }
  return new BridgeError("PUBLISH_UNCERTAIN", "No valid receipt. Check the draft in Sclyp before retrying.");
}
export function desktopPublication(method, params) {
  return method?.startsWith("publicationDesk.") ||
    (method === "publication.list" && params?.includeUndated !== undefined) ||
    (["publication.prepare", "publication.coverCandidates"].includes(method) &&
      (params?.folderId !== undefined || params?.fileId !== undefined));
}
export const draftDeliveries = new Map([
  ["publicationDesk.publishInstagram", { label: "Instagram", grant: "instagramAutoPublish",
    late: "queued an Instagram delivery. Check get_publication_status to verify publication" }],
  ["publicationDesk.publishYouTube", { label: "YouTube", grant: "youtubeAutoPublish",
    late: "queued a YouTube delivery. Check get_publication_status to verify the upload" }],
  ["publicationDesk.sendTikTokInbox", { label: "TikTok Inbox", grant: "tiktokAutoInbox",
    late: "queued a TikTok Inbox delivery. Check get_publication_status. The user still has to finish the post in TikTok" }],
]);
export const accountPublicationRead = method => ["publication.list", "publication.status", "publication.listTargets"].includes(method);
export const accountMethod = method => method === "account.status" || method === "account.refresh";
export const updateMethod = method => ["update.status", "update.check", "update.install", "update.cancel"].includes(method);
const deskId = id => typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
const localId = id => typeof id === "string" && /^[A-Za-z0-9._:-]{1,120}$/.test(id);
const displayName = name => typeof name === "string" && !!name && !/[\\/\p{Cc}]/u.test(name);
const utcInstant = value => typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
function deskFolders(rows) {
  if (!Array.isArray(rows)) throw publicationFailure();
  return rows.map(row => {
    if (!deskId(row?.id) || !displayName(row?.name) || (row.covers !== undefined && typeof row.covers !== "boolean"))
      throw publicationFailure();
    return { id: row.id, name: row.name, ...(row.covers === undefined ? {} : { covers: row.covers }) };
  });
}
function checkedFrame(value, maxBytes = 1_048_576) {
  const { data, mimeType } = value ?? {};
  if (mimeType !== "image/jpeg" || typeof data !== "string" || data.length > 4 * Math.ceil(maxBytes / 3)) throw publicationFailure();
  const bytes = Buffer.from(data, "base64");
  if (bytes.length < 4 || bytes.length > maxBytes || bytes.toString("base64") !== data ||
      bytes.readUInt16BE() !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) throw publicationFailure();
  return { data, mimeType };
}
function deskReply(method, params, value) {
  switch (method) {
    case "publicationDesk.access": {
      const { agentEnabled, permissions, folders, capabilities } = value ?? {};
      const { calendar, details, prepare, batch } = permissions ?? {};
      const { youtube, tiktokInbox, tiktokDirect, maxBatchSize } = capabilities ?? {};
      if (![agentEnabled, calendar, details, prepare, batch, youtube, tiktokInbox, tiktokDirect].every(v => typeof v === "boolean") ||
          !Number.isSafeInteger(maxBatchSize) || maxBatchSize < 1 || maxBatchSize > 50) throw publicationFailure();
      const providerFlags = {};
      for (const key of ["instagramReels", "instagramTrials", "instagramLocalSchedule", "instagramAutoPublish", "youtubeAutoPublish", "tiktokAutoInbox",
        "instagramPending", "instagramUnavailable", "youtubePending", "youtubeUnavailable"]) {
        if (capabilities[key] === undefined) continue;
        if (typeof capabilities[key] !== "boolean") throw publicationFailure();
        providerFlags[key] = capabilities[key];
      }
      const grants = { calendar, details, prepare, batch };
      for (const key of ["analytics", "mediaEvidence", "analyticsEdit", "instagramAutoPublish", "youtubeAutoPublish", "tiktokAutoInbox"]) {
        if (permissions[key] === undefined) continue;
        if (typeof permissions[key] !== "boolean") throw publicationFailure();
        grants[key] = permissions[key];
      }
      return { agentEnabled, permissions: grants,
        folders: agentEnabled && prepare ? deskFolders(folders) : [],
        capabilities: { youtube, tiktokInbox, tiktokDirect, ...providerFlags, maxBatchSize, settings: "Видео → Агент" } };
    }
    case "publicationDesk.requestAccess":
      if (value?.requested === true && value.folderId === undefined) return { requested: true };
      if (value?.requested === false && params.folderPath !== undefined && deskId(value.folderId))
        return { requested: false, folderId: value.folderId };
      break;
    case "publicationDesk.folders":
      return { folders: deskFolders(value?.folders) };
    case "publicationDesk.files": {
      const { folderId, files, truncated } = value ?? {};
      if (!deskId(folderId) || folderId !== params.folderId || typeof truncated !== "boolean" ||
          !Array.isArray(files) || files.length > (params.limit ?? 100) || (truncated && !files.length)) break;
      return { folderId, files: files.map(file => {
        if (file?.folderId !== folderId || !deskId(file.fileId) || !displayName(file.name) ||
            !Number.isSafeInteger(file.bytes) || file.bytes < 0) throw publicationFailure();
        return { folderId, fileId: file.fileId, name: file.name, bytes: file.bytes };
      }), truncated };
    }
    case "publicationDesk.frame":
      return checkedFrame(value);
    case "publicationDesk.publishInstagram":
    case "publicationDesk.publishYouTube":
    case "publicationDesk.sendTikTokInbox": {
      const { draftId, revision, deliveryIds, queued } = value ?? {};
      if (!localId(draftId) || draftId !== params.draftId || queued !== true ||
          !Number.isSafeInteger(revision) || revision !== params.expectedRevision + 1 ||
          !Array.isArray(deliveryIds) || deliveryIds.length !== 1 || !localId(deliveryIds[0])) break;
      return { draftId, revision, deliveryIds, queued };
    }
    case "publicationDesk.orders": {
      if (!Array.isArray(value?.orders)) break;
      return { orders: value.orders.map(order => {
        const { id, folderId, targetId, timeZone, expiresAt, items } = order ?? {};
        if (!localId(id) || !deskId(folderId) || !localId(targetId) || !utcInstant(expiresAt) ||
            typeof timeZone !== "string" || !/^[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+){0,3}$/.test(timeZone) ||
            !Array.isArray(items) || !items.length || items.length > 50) throw publicationFailure();
        const seen = new Set();
        return { id, folderId, targetId, timeZone, expiresAt, items: items.map(row => {
          const { fileId, publishAt, draftId } = row ?? {};
          if (!deskId(fileId) || seen.has(fileId) || !utcInstant(publishAt) ||
              (draftId != null && !localId(draftId))) throw publicationFailure();
          seen.add(fileId);
          return { fileId, publishAt, ...(draftId != null && { draftId }) };
        }) };
      }) };
    }
    case "publicationDesk.runOrder":
    case "publicationDesk.prepareBatch": {
      if (!Array.isArray(value?.items) || value.items.length !== params.items?.length) break;
      const seen = new Set(), drafts = new Set();
      return { items: value.items.map(row => {
        const { index, draftId, revision, publishAt, error } = row ?? {};
        if (!Number.isSafeInteger(index) || index < 0 || index >= params.items.length || seen.has(index)) throw publicationFailure();
        seen.add(index);
        if (error !== undefined) {
          if (method === "publicationDesk.runOrder" || draftId !== undefined || revision !== undefined || typeof error !== "string" ||
              !error.startsWith("PUBLISH_") || !Object.hasOwn(ERRORS, error)) throw publicationFailure();
          return { index, error };
        }
        if (!localId(draftId) || drafts.has(draftId) || !Number.isSafeInteger(revision) || revision <= 0 ||
            ((publishAt != null || method === "publicationDesk.runOrder") && !utcInstant(publishAt))) throw publicationFailure();
        drafts.add(draftId);
        return { index, draftId, revision, ...(publishAt != null && { publishAt }) };
      }) };
    }
    case "publicationDesk.requestBatchReview":
      if (localId(value?.batchId) && value.needsUserAction === true) return { batchId: value.batchId, needsUserAction: true };
      break;
    default:
      try { return analyticsReply(method, params, value, checkedFrame); }
      catch { throw publicationFailure(); }
  }
  throw publicationFailure();
}
const instagramStages = new Set(["validate", "openLink", "uploadCover", "uploadPart", "completeUpload",
  "createContainer", "directUpload", "containerStatus", "publish"]);
const statusDetails = new Set(["missing", "null", "empty", "numeric", "textWithCode", "textWithoutCode", "unrecognizedText", "unexpectedType"]);
const instagramReasons = new Set(["downloadTimeout", "downloadFailed", "unsupportedFormat", "uploadFailed", "notReady", "accountRestricted"]);
const readStates = new Set(["none", "head", "partial", "complete", "interrupted", "failed", "unknown"]);
const mediaWarnings = new Set(["sizeAbove300MB", "videoBitrateAbove25Mbps", "audioBitrateAbove128Kbps", "editList", "moovAfterMedia"]);

function safeInstagramDiagnostic(raw) {
  if (!instagramStages.has(raw?.stage)) return;
  const result = { stage: raw.stage };
  if (Number.isInteger(raw.httpStatus) && raw.httpStatus >= 100 && raw.httpStatus <= 599) result.httpStatus = raw.httpStatus;
  for (const key of ["metaCode", "metaSubcode"]) {
    if (Number.isInteger(raw[key]) && raw[key] >= -2147483648 && raw[key] <= 2147483647) result[key] = raw[key];
  }
  if (typeof raw.isTransient === "boolean") result.isTransient = raw.isTransient;
  if (["ERROR", "EXPIRED"].includes(raw.containerStatus)) result.containerStatus = raw.containerStatus;
  if (statusDetails.has(raw.statusDetail)) result.statusDetail = raw.statusDetail;
  if (instagramReasons.has(raw.reason)) result.reason = raw.reason;
  const reads = {};
  for (const key of ["video", "cover"]) if (readStates.has(raw.reads?.[key])) reads[key] = raw.reads[key];
  if (Object.keys(reads).length) result.reads = reads;
  const media = raw.media;
  if (Number.isSafeInteger(media?.sizeBytes) && media.sizeBytes > 0) {
    const file = { sizeBytes: media.sizeBytes };
    for (const key of ["videoBitrateBps", "audioBitrateBps"]) {
      if (Number.isSafeInteger(media[key]) && media[key] > 0) file[key] = media[key];
    }
    for (const key of ["hasEditList", "moovAtFront"]) if (typeof media[key] === "boolean") file[key] = media[key];
    if (Array.isArray(media.warnings)) file.warnings = [...new Set(media.warnings.filter(w => mediaWarnings.has(w)))];
    result.media = file;
  }
  return result;
}

async function publicationReply(method, params, reply) {
  let value;
  try { value = await reply; }
  catch (error) { throw error instanceof BridgeError ? publicationFailure(error.code, error.envelope) : publicationFailure(); }
  if (value?.ok === false || value?.error) throw publicationFailure(value.code ?? value.error?.code, value.error ?? value);
  if (method.startsWith("publicationDesk.")) return deskReply(method, params, value);
  if (method === "publication.status" && Array.isArray(value?.deliveries)) {
    for (const row of value.deliveries) {
      if (!row || !Object.hasOwn(row, "instagramDiagnostic")) continue;
      const safe = row.provider === "instagram" && ["failed", "uncertain"].includes(row.status)
        && safeInstagramDiagnostic(row.instagramDiagnostic);
      if (safe) row.instagramDiagnostic = safe;
      else delete row.instagramDiagnostic;
    }
  }
  const status = publicationStatuses.get(method);
  if (!status) return value;
  const { draftId, revision } = value ?? {};
  const expected = method === "publication.prepare" ? 1 : params.expectedRevision +
    (method === "publication.requestReview" || method === "publication.discard" ? 0 : 1);
  if (!localId(draftId) ||
      (params.draftId !== undefined && params.draftId !== draftId) ||
      !Number.isSafeInteger(revision) || revision <= 0 || revision !== expected || value.status !== status) {
    throw publicationFailure();
  }
  return { draftId, revision, status };
}

const APP_IDENTIFIER = "app.sclyp.desktop";

export function appLocalDataDir(env = process.env, platform = process.platform) {
  if (platform === "darwin") return posix.join(env.HOME || ".", "Library", "Application Support", APP_IDENTIFIER);
  const path = platform === "win32" ? win32 : posix;
  return path.join(env.LOCALAPPDATA || path.join(env.USERPROFILE || env.HOME || ".", "AppData", "Local"), APP_IDENTIFIER);
}

export function defaultSessionPath(env = process.env, platform = process.platform) {
  if (env.SCLYP_AGENT_BRIDGE_SESSION) return env.SCLYP_AGENT_BRIDGE_SESSION;
  return (platform === "win32" ? win32 : posix).join(appLocalDataDir(env, platform), "agent-bridge", "session.json");
}

export const clampTimeout = (value) => Math.min(600_000, Math.max(1_000, Number.isFinite(value) ? Math.round(value) : DEFAULT_TIMEOUT_MS));

function unavailable(detail) {
  return new BridgeError("BRIDGE_UNAVAILABLE",
    `${detail} Sclyp is not running or its agent bridge is disabled. Start Sclyp and turn on Settings → Application settings → ` +
    `"MCP control" on the same computer and user account. Retry get_status.`);
}

async function readSession(sessionPath) {
  let text;
  try { text = await readFile(sessionPath, "utf8"); }
  catch (error) {
    if (error && error.code === "ENOENT") throw unavailable("Agent bridge session file not found.");
    throw unavailable(`Cannot read agent bridge session file (${error && error.code || "error"}).`);
  }
  let session;
  try { session = JSON.parse(text.replace(/^﻿/, "")); }
  catch { throw unavailable("Agent bridge session file is not valid JSON. Restart Sclyp."); }
  if (!session || session.protocol !== BRIDGE_PROTOCOL || !Number.isInteger(session.port) || session.port < 1 || session.port > 65535
    || typeof session.token !== "string" || !session.token) {
    throw new BridgeError("BRIDGE_UNAVAILABLE", `Agent bridge session has an unsupported shape or protocol (expected protocol ${BRIDGE_PROTOCOL}). Update Sclyp and check the MCP adapter path.`);
  }
  return { text, session };
}

export async function launchTarget({ env = process.env, platform = process.platform,
    resources = fileURLToPath(new URL("../", import.meta.url)), sessionPath = defaultSessionPath(env, platform) } = {}) {
  const denied = () => new BridgeError("LAUNCH_NOT_ALLOWED", "Enable MCP control and allow launch from plugins in Sclyp settings, then use the installed plugin.");
  if (platform !== "darwin" && platform !== "win32") throw denied();
  const path = platform === "win32" ? win32 : posix;
  const dir = path.join(appLocalDataDir(env, platform), "agent-bridge");
  const marker = path.join(dir, "allow-launch");
  const executable = env.SCLYP_APP_EXECUTABLE;
  if (!executable || !path.isAbsolute(executable) || !path.isAbsolute(dir)
      || sessionPath !== path.join(dir, "session.json")) throw denied();
  const expected = platform === "win32" ? path.join(resources, "sclyp.exe") : path.resolve(resources, "../MacOS/sclyp");
  try {
    const info = await lstat(marker);
    if (!info.isFile() || info.size !== 2 || (await readFile(marker, "utf8")) !== "1\n"
        || !(await lstat(expected)).isFile() || await realpath(expected) !== await realpath(executable)) throw denied();
    if (platform === "darwin") {
      const bundle = path.resolve(resources, "../..");
      if (path.extname(bundle) !== ".app" || path.resolve(resources) !== path.join(bundle, "Contents", "Resources")) throw denied();
      return { file: "/usr/bin/open", args: ["-g", "-j", bundle, "--args", "--agent-background"] };
    }
    return { file: expected, args: ["--agent-background"] };
  } catch { throw denied(); }
}

function spawnSclyp({ file, args }) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(SCLYP_|TAURI_|NODE_OPTIONS$|NODE_PATH$)/i.test(key)));
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { env, stdio: "ignore", detached: true, windowsHide: true, shell: false });
    child.once("error", () => reject(new BridgeError("LAUNCH_FAILED", "Cannot launch the installed Sclyp application.")));
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}

export class BridgeClient {
  constructor({ sessionPath = defaultSessionPath(), log = () => {} } = {}) {
    this.sessionPath = sessionPath;
    this.log = log;
    this.conn = null;
    this.nextId = 1;
    this.target = null;
    this.launching = null;
    this.selecting = false;
  }

  get appVersion() { return this.conn?.appVersion; }

  async start() {
    if (!this.launching) this.launching = this.#start().finally(() => { this.launching = null; });
    return this.launching;
  }

  async #start() {
    try { return await this.request("bridge.status", {}); }
    catch (error) { if (error.code !== "BRIDGE_UNAVAILABLE") throw error; }
    await spawnSclyp(await launchTarget({ sessionPath: this.sessionPath }));
    const deadline = Date.now() + 45_000;
    do {
      await delay(350);
      try { return await this.request("bridge.status", {}, { timeoutMs: 5_000 }); }
      catch (error) { if (!["BRIDGE_UNAVAILABLE", "BRIDGE_DISCONNECTED"].includes(error.code)) throw error; }
    } while (Date.now() < deadline);
    throw new BridgeError("LAUNCH_TIMEOUT", "Sclyp was launched but did not confirm a bridge connection. Check MCP control in Settings.");
  }

  async request(method, params = {}, options = {}) {
    if (method === "bridge.start") return this.start();
    if (["recipeShop.search","recipeShop.detail","recipeShop.author"].includes(method)) {
      return this.#send(method, params, options);
    }
    if (method === "bridge.status") {
      return this.#send(method, this.target ? { backgroundSessionId: this.target } : params, options);
    }
    if (desktopPublication(method, params)) {
      return publicationReply(method, params, this.#send(method, params, options));
    }
    if (updateMethod(method)) {
      let result;
      try { result = await this.#send(method, params, options); }
      catch (error) {
        const code = error instanceof BridgeError && Object.hasOwn(ERRORS, error.code) ? error.code : "INTERNAL";
        if (method === "update.status" && ["BRIDGE_UNAVAILABLE","BRIDGE_DISCONNECTED"].includes(code))
          return readUpdateJournal(appLocalDataDir());
        if (code === "INTERNAL" && error.envelope) throw new BridgeError(error.code, undefined, undefined, error.envelope);
        throw new BridgeError(code, ERRORS[code].hint);
      }
      try {
        if (method === "update.install") return updateReceipt(result);
        if (method === "update.cancel") return updateReceipt(result, params.attemptId);
        return updateReply(result, method === "update.check");
      }
      catch { throw new BridgeError("INTERNAL", "Sclyp returned an incomplete update status."); }
    }
    if (accountMethod(method)) {
      try { return await this.#send(method, params, options); }
      catch (error) {
        const code = error instanceof BridgeError && Object.hasOwn(ERRORS, error.code)
          ? error.code : "ACCOUNT_SERVICE_UNAVAILABLE";
        const detail = boundedDetail(code, error?.envelope);
        if (detail?.v === 1 && typeof error.envelope.hint === "string" && error.envelope.hint.endsWith(CATALOG_HINT))
          detail.hint = ERRORS[code].hint + " " + CATALOG_HINT;
        throw new BridgeError(code, ERRORS[code].hint, undefined, detail);
      }
    }
    if (method === "support.send" || method.startsWith("recording.") || method === "background.status" || method === "background.control") {
      return this.#send(method, params, options);
    }
    if (this.selecting && !accountPublicationRead(method))
      throw new BridgeError("BACKGROUND_BUSY", "Wait for the current project selection to finish.");
    if (method === "workspace.open" || method === "background.attach") {
      this.selecting = true;
      try {
        const { background, ...input } = params;
        const result = await this.#send(background === true ? "background.open" : method, input, options);
        const scoped = background === true || method === "background.attach" || result?.background === true;
        if (scoped && (!result || typeof result.sessionId !== "string" || !result.sessionId.length)) {
          throw new BridgeError("BACKGROUND_TARGET_LOST", "The application did not confirm the selected background session.");
        }
        this.target = scoped ? result.sessionId : null;
        return result;
      } catch (error) {
        if (!this.target && (method === "background.attach" || params.background)) this.target = "unconfirmed";
        throw error;
      } finally { this.selecting = false; }
    }
    const reply = this.target ? this.#send("background.request", { sessionId: this.target, method, params }, options)
      : this.#send(method, params, options);
    return method.startsWith("publication.") ? publicationReply(method, params, reply) : reply;
  }

  async #send(method, params, { timeoutMs } = {}) {
    const timeout = clampTimeout(timeoutMs ?? DEFAULT_TIMEOUT_MS);
    const conn = await this.#connection();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        conn.pending.delete(id);
        reject(new BridgeError("TIMEOUT", `No response to ${method} within ${timeout} ms.`, undefined, { params: { timeoutMs: timeout } }));
      }, timeout + LOCAL_GRACE_MS);
      conn.pending.set(id, { resolve, reject, timer });
      conn.socket.write(`${JSON.stringify({ id, method, params, timeoutMs: timeout })}\n`, (error) => {
        if (!error) return;
        clearTimeout(timer); conn.pending.delete(id);
        reject(new BridgeError("BRIDGE_DISCONNECTED", `Failed to send ${method}: ${error.message}`));
      });
    });
  }

  close() {
    if (this.conn) this.conn.socket.destroy();
    this.conn = null;
  }

  async #connection() {
    let session, text;
    try { ({ session, text } = await readSession(this.sessionPath)); }
    catch (error) { this.close(); throw error; }
    if (this.conn && this.conn.key !== text) {
      this.log("session file changed; reconnecting");
      this.close();
    }
    if (!this.conn) this.conn = this.#open(session, text);
    const conn = this.conn;
    try { await conn.ready; }
    catch (error) { if (this.conn === conn) this.conn = null; throw error; }
    return conn;
  }

  #open(session, key) {
    const socket = connect({ host: "127.0.0.1", port: session.port });
    socket.setEncoding("utf8");
    socket.setNoDelay(true);
    const conn = { socket, key, pending: new Map(), ready: null };
    let helloDone = false, settleHello;
    conn.ready = new Promise((resolve, reject) => { settleHello = { resolve, reject }; });
    conn.ready.catch(() => {});
    const helloTimer = setTimeout(() => {
      fail(new BridgeError("BRIDGE_UNAVAILABLE", `Agent bridge did not answer hello within ${HELLO_TIMEOUT_MS} ms.`));
    }, HELLO_TIMEOUT_MS);

    const fail = (error) => {
      clearTimeout(helloTimer);
      if (!helloDone) { helloDone = true; settleHello.reject(error); }
      for (const [id, entry] of conn.pending) { clearTimeout(entry.timer); conn.pending.delete(id); entry.reject(error); }
      socket.destroy();
      if (this.conn === conn) this.conn = null;
    };

    const onMessage = (message) => {
      if (!helloDone) {
        if (!message || message.type !== "hello") return fail(new BridgeError("BAD_REQUEST", "Agent bridge sent an unexpected first message."));
        clearTimeout(helloTimer);
        helloDone = true;
        if (message.ok !== true) {
          const code = message.error && message.error.code || "UNAUTHORIZED";
          const detail = message.error && message.error.message || "Hello rejected.";
          const error = new BridgeError(code, code === "UNAUTHORIZED"
            ? "The bridge session does not match the running app. Close any other copies of Sclyp, restart Sclyp and retry get_status."
            : detail, undefined, message.error);
          settleHello.reject(error);
          return fail(error);
        }
        const version = message.app?.version;
        if (typeof version === "string" && version.length <= 96 &&
            /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) {
          conn.appVersion = version;
        }
        settleHello.resolve();
        return;
      }
      const entry = message && conn.pending.get(message.id);
      if (!entry) return;
      conn.pending.delete(message.id);
      clearTimeout(entry.timer);
      if (message.ok === true) entry.resolve(message.result);
      else entry.reject(new BridgeError(message.error && message.error.code || "INTERNAL", message.error && message.error.message || "Bridge request failed.", message.error?.causeCode, message.error));
    };

    let parts = [], partLength = 0;
    socket.on("data", (chunk) => {
      let start = 0, index;
      while ((index = chunk.indexOf("\n", start)) !== -1) {
        parts.push(chunk.slice(start, index));
        const line = parts.join("").trim();
        parts = []; partLength = 0; start = index + 1;
        if (!line) continue;
        let message;
        try { message = JSON.parse(line); } catch { return fail(new BridgeError("INTERNAL", "Agent bridge sent invalid JSON.")); }
        onMessage(message);
      }
      if (start < chunk.length) {
        parts.push(chunk.slice(start)); partLength += chunk.length - start;
        if (partLength > MAX_LINE_CHARS) fail(new BridgeError("INTERNAL", "Agent bridge response line is too large."));
      }
    });
    socket.on("connect", () => {
      const hello = {
        type: "hello", protocol: BRIDGE_PROTOCOL, errorEnvelope: 1, token: session.token,
        adapter: ADAPTER, client: this.declaredClient, clientName: this.clientName,
      };
      socket.write(JSON.stringify(hello) + "\n");
    });
    socket.on("error", (error) => {
      if (!helloDone && (error.code === "ECONNREFUSED" || error.code === "ECONNRESET")) {
        fail(unavailable("The previous bridge session no longer accepts connections."));
      } else fail(new BridgeError("BRIDGE_DISCONNECTED", `Agent bridge connection error (${error.code ?? "unknown"}). The next call reconnects.`));
    });
    socket.on("close", () => {
      fail(new BridgeError("BRIDGE_DISCONNECTED", helloDone
        ? "Agent bridge connection closed (app exited or restarted). The next call reconnects."
        : "Agent bridge closed the connection during hello."));
    });
    return conn;
  }
}
