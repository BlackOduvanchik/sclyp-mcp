import { lstat, readFile, realpath } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { connect } from "node:net";
import { posix, win32 } from "node:path";

export const BRIDGE_PROTOCOL = 1;
const HELLO_TIMEOUT_MS = 5_000;
const DEFAULT_TIMEOUT_MS = 30_000;
const LOCAL_GRACE_MS = 5_000;
const MAX_LINE_CHARS = 64 * 1024 * 1024;

export class BridgeError extends Error {
  constructor(code, message, causeCode) {
    super(typeof message === "string" && message.trim() ? message : "Sclyp rejected this request.");
    this.name = "BridgeError";
    this.code = code;
    if (((code === "UNAVAILABLE" || code === "UNSAVED_CHANGES") && causeCode === "PROJECT_PATH_REQUIRED") ||
        (code === "UNSAVED_CHANGES" && ["REELS_UPDATE_MissingOwners", "REELS_UPDATE_MONTAGE_STILL_MOUNTED", "NLE_UPDATE_REELS_STILL_MOUNTED"].includes(causeCode))) {
      this.causeCode = causeCode;
    }
  }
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

// These messages can reach a model. Keep the local user directory and session details private.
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

// Plugin activation never starts the editor. Only the separate start_sclyp
// tool may start the adjacent, installed application, following an explicit
// opt-in in Sclyp. No tool argument supplies a path, URL, command or flag.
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
  // Keep the server's STDIO private. No shell and no inherited MCP session
  // override, editor startup request, or plugin-only settings in the child.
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
    this.conn = null; // { socket, key, ready: Promise, pending: Map, app }
    this.nextId = 1;
    this.target = null;
    this.launching = null;
    this.selecting = false;
  }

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

  // The target is bound to this MCP server, never to the globally active window.
  // Retain it over socket/session changes. A lost connection requires explicit
  // background_attach; a stale command must not be replayed in the main editor.
  async request(method, params = {}, options = {}) {
    if (method === "bridge.start") return this.start();
    if (method === "bridge.status") {
      return this.#send(method, this.target ? { backgroundSessionId: this.target } : params, options);
    }
    if (method === "support.send" || method.startsWith("recording.") || method === "background.status" || method === "background.control") {
      return this.#send(method, params, options);
    }
    if (this.selecting) throw new BridgeError("BACKGROUND_BUSY", "Wait for the current project selection to finish.");
    if (method === "workspace.open" || method === "background.attach") {
      this.selecting = true;
      try {
        const { background, ...input } = params;
        const scoped = background === true || method === "background.attach";
        const result = await this.#send(background === true ? "background.open" : method, input, options);
        if (scoped && (!result || typeof result.sessionId !== "string" || !result.sessionId.length)) {
          throw new BridgeError("BACKGROUND_TARGET_LOST", "The application did not confirm the selected background session.");
        }
        this.target = scoped ? result.sessionId : null;
        return result;
      } catch (error) {
        // An ambiguous reply is never permission to operate on another project.
        if (!this.target && (method === "background.attach" || params.background)) this.target = "unconfirmed";
        throw error;
      } finally { this.selecting = false; }
    }
    if (this.target) return this.#send("background.request", { sessionId: this.target, method, params }, options);
    return this.#send(method, params, options);
  }

  /** Sends one bridge request; reconnects lazily when the socket closed or the app restarted. */
  async #send(method, params, { timeoutMs } = {}) {
    const timeout = clampTimeout(timeoutMs ?? DEFAULT_TIMEOUT_MS);
    const conn = await this.#connection();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        conn.pending.delete(id);
        reject(new BridgeError("TIMEOUT", `No response to ${method} within ${timeout} ms.`));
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
    const conn = { socket, key, pending: new Map(), app: null, ready: null };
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
            : detail);
          settleHello.reject(error);
          return fail(error);
        }
        conn.app = message.app || null;
        settleHello.resolve();
        return;
      }
      const entry = message && conn.pending.get(message.id);
      if (!entry) return; // late or unknown id
      conn.pending.delete(message.id);
      clearTimeout(entry.timer);
      if (message.ok === true) entry.resolve(message.result);
      else entry.reject(new BridgeError(message.error && message.error.code || "INTERNAL", message.error && message.error.message || "Bridge request failed.", message.error?.causeCode));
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
      socket.write(`${JSON.stringify({ type: "hello", protocol: BRIDGE_PROTOCOL, token: session.token })}\n`);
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
