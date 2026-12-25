// Offline observations only. The adapter supplies the app-local directory.
import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import { isAbsolute, join, parse, relative, resolve } from "node:path";
import { CODE, ERRORS, LEGACY, REF } from "./errors.generated.mjs";
import { CATALOG_HINT } from "./catalog.generated.mjs";

const stages = ["download", "prepare", "install", "first_start"];
const U64 = (1n << 64n) - 1n;
const count = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const version = v => typeof v === "string" && v.length <= 62 && v.split(".").length === 3 &&
  v.split(".").every(part => /^(0|[1-9][0-9]{0,19})$/.test(part) && BigInt(part) <= U64);
function check(ok) {
  if (!ok) throw new Error("Invalid update journal");
}

// Keep native u64 identifiers exact, including values above JS safe integers.
function identifier(key, value, context) {
  if ((key === "id" || key === "operation") && typeof value === "number") {
    const digits = context?.source ?? (count(value) ? String(value) : "");
    if (/^[1-9][0-9]{0,19}$/.test(digits)) return BigInt(digits);
  }
  return value;
}

// JSON.parse alone silently takes the last of two contradictory fields.
function parseRow(line) {
  const levels = [];
  for (const [token, quoted, colon] of line.matchAll(/("(?:\\.|[^"\\])*")(\s*:)?|[{}\[\]]/g)) {
    if (colon) {
      const key = JSON.parse(quoted);
      const keys = levels.at(-1);
      check(!keys.has(key));
      keys.add(key);
    } else if (token === "{" || token === "[") {
      check(levels.length < 16);
      levels.push(new Set());
    } else if (!quoted) levels.pop();
  }
  return JSON.parse(line, identifier);
}

const stat = path => lstat(path, { bigint: true });
const same = (a, b) => a.dev === b.dev && a.ino === b.ino && a.mtimeNs === b.mtimeNs &&
  a.ctimeNs === b.ctimeNs && a.size === b.size && a.nlink === b.nlink;

async function readRows(folder, name, limit, rows, optional = false) {
  const path = join(folder, name);
  let entry;
  try { entry = await stat(path); }
  catch (error) {
    if (optional && error.code === "ENOENT") return [];
    throw error;
  }
  check(entry.isFile() && entry.nlink === 1n && entry.size <= limit);
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    check(same(entry, await handle.stat({ bigint: true })));
    const buffer = Buffer.alloc(Number(entry.size) + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    check(bytesRead === buffer.length - 1 && same(entry, await stat(path)) &&
      same(entry, await handle.stat({ bigint: true })));
    const lines = new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, bytesRead)).split("\n");
    if (lines.at(-1) === "") lines.pop();
    check(lines.length <= rows);
    return lines.map(parseRow);
  } finally {
    await handle.close();
  }
}

function history(rows) {
  const attempts = [];
  let previous = 0n;
  for (const { id, from, target, ending, step, progress, startedMs, changedMs, retries, error } of rows) {
    check(typeof id === "bigint" && id >= previous && id < U64 && version(from) &&
      (target === null || version(target)) && [null, "failed", "installed", "superseded"].includes(ending));
    check(stages.includes(step) && ["running", "done", "stopped", "failed"].includes(progress) &&
      (ending === null || progress !== "running") &&
      count(startedMs) && count(changedMs) && changedMs >= startedMs && count(retries, 0xffffffff));
    let attempt = attempts.at(-1);
    if (id !== previous) {
      check(!attempt || attempt.ending !== null);
      attempt = { id: String(id), from, target, ending, steps: [] };
      attempts.push(attempt);
      previous = id;
    }
    const prior = attempt.steps.at(-1);
    check(attempt.from === from && attempt.target === target && attempt.ending === ending &&
      (!prior || (stages.indexOf(step) > stages.indexOf(prior.step) && prior.progress !== "running")));
    const stage = { step, progress, startedMs, changedMs, retries };
    if (error != null) {
      check(error.v === 1 && typeof error.code === "string" && CODE.test(error.code) &&
        typeof error.ref === "string" && REF.test(error.ref));
      if (Object.hasOwn(ERRORS, error.code) || Object.hasOwn(LEGACY, error.code)) stage.code = error.code;
    }
    attempt.steps.push(stage);
  }
  return attempts.slice(-8);
}

const failures = new Map([
  ["verification_failed", "UPDATE_HANDOFF_FAILED"],
  ["launch_cancelled", "UPDATE_ELEVATION_DECLINED"],
  ["launch_failed", "UPDATE_INSTALLER_LAUNCH_FAILED"],
  ["installer_failed", "UPDATE_INSTALLER_FAILED"],
]);

export const UPDATE_PHASES = ["opening", "idle", "upToDate", "cancelled", "checking", "downloading",
  "verifying", "cancelling", "available", "paused", "ready", "preparing", "handingOff", "installing", "failed", "blocked", "unknown"];
export const UPDATE_BLOCKERS = ["editor_window_open", "background_project", "recording", "active_work", "bridge_busy", "sclyp_window_used_recently", "window_activity_unknown"];
export const INSTALL_PHASES = ["queued", "checking", "downloading", "awaitingUser", "countdown", "preparing",
  "installing", "cancelling", "cancelled", "blocked", "failed", "upToDate", "unknown"];
export const UPDATE_HEALTH = ["ok", "blocked", "failed", "unknown", "attention"];
export const UPDATE_ENDINGS = ["installed", "failed", "superseded", "unknown"];
export const STEP_PROGRESS = ["running", "done", "stopped", "failed", "unknown"];
export const ATTEMPT_PATTERN = "^[0-9a-f]{32}$";
const attemptPattern = new RegExp(ATTEMPT_PATTERN);
// A newer Sclyp can say a word that this adapter does not know. It is never repeated, and the rest of the reply is kept.
const word = (value, words, other = "unknown") => {
  check(typeof value === "string");
  return words.includes(value) ? value : other;
};
export function updateReceipt(value, expectedId) {
  const { attemptId } = value;
  check(typeof attemptId === "string" && attemptPattern.test(attemptId));
  const phase = word(value.phase, INSTALL_PHASES);
  if (expectedId !== undefined) check(attemptId === expectedId && ["cancelling","cancelled","unknown"].includes(phase));
  return { attemptId, phase };
}
// A newer Sclyp has codes that this adapter does not know. The form alone keeps out text and paths.
const knownCode = value => typeof value === "string" &&
  (CODE.test(value) || Object.hasOwn(LEGACY, value));

// Treat even an authenticated reply as versioned input. Copy only verified
// scalars. Neither error details nor an offered package URL are agent data.
export function updateReply(value, probe) {
  const { installed, progress, offer, blockers, agentInstall, attempts, code, cached, adapter, restartRequired } = value;
  check(version(installed) && (code === null || knownCode(code)));
  check(count(progress.receivedBytes) && (progress.totalBytes === null ||
    count(progress.totalBytes) && progress.receivedBytes <= progress.totalBytes));
  check(offer === null || version(offer.version) && count(offer.bytes) && offer.bytes > 0);
  check(Array.isArray(blockers) && blockers.length <= 32 && new Set(blockers).size === blockers.length);
  check(restartRequired === undefined || typeof restartRequired === "boolean");
  check(typeof agentInstall.allowed === "boolean" && (agentInstall.attemptsLeft === null || count(agentInstall.attemptsLeft)));
  check(value.next === null || count(value.next.afterMs, 86400000));
  const next = value.next && word(value.next.tool, ["update_check", "update_status"], null);
  check(Array.isArray(attempts) && attempts.length <= 8);
  let previous = 0n;
  const recent = attempts.map(({ id, from, target, ending, steps }, index) => {
    check(typeof id === "string" && /^[1-9][0-9]{0,19}$/.test(id) && BigInt(id) > previous && BigInt(id) < U64);
    previous = BigInt(id);
    check(version(from) && (target === null || version(target)) && (ending !== null || index === attempts.length - 1));
    check(Array.isArray(steps) && steps.length > 0 && steps.length <= 32);
    let last = -1;
    const entries = steps.map((entry, i) => {
      const { startedMs, changedMs, retries, code } = entry;
      const step = word(entry.step, stages), progress = word(entry.progress, STEP_PROGRESS);
      if (step !== "unknown") {
        check(stages.indexOf(step) > last);
        last = stages.indexOf(step);
      }
      check((progress !== "running" || (ending === null && i === steps.length - 1)) &&
        count(startedMs) && count(changedMs) && count(retries, 0xffffffff) && (code === undefined || knownCode(code)));
      return { step, progress, startedMs, changedMs, retries, ...(code && { code }) };
    });
    return { id, from, target, ending: ending === null ? null : word(ending, UPDATE_ENDINGS), steps: entries };
  });
  const result = { installed, ring: value.ring === null ? null : word(value.ring, ["beta"], null),
    phase: word(value.phase, UPDATE_PHASES), health: word(value.health, UPDATE_HEALTH), code,
    // One that is not known still keeps the update away.
    blockers: [...new Set(blockers.map(item => word(item, UPDATE_BLOCKERS, "active_work")))],
    offer: offer && { version: offer.version, bytes: offer.bytes },
    progress: { receivedBytes: progress.receivedBytes, totalBytes: progress.totalBytes },
    agentInstall: { allowed: agentInstall.allowed, attemptsLeft: agentInstall.attemptsLeft },
    attempts: recent, next: next && { tool: next, afterMs: value.next.afterMs } };
  if (restartRequired === true) result.restartRequired = true;
  if (agentInstall.request !== undefined) {
    const request = updateReceipt(agentInstall.request);
    const { code, remainingSeconds } = agentInstall.request;
    check((code === null || knownCode(code)) && (remainingSeconds === null ||
      ["countdown", "unknown"].includes(request.phase) && count(remainingSeconds)));
    result.agentInstall.request = { ...request, code, remainingSeconds };
  }
  if (probe) {
    check(typeof cached === "boolean");
    result.cached = cached;
  }
  if (adapter !== undefined) {
    check(["current","unknown","stale"].includes(adapter.catalog));
    const newSessionAdvised = adapter.catalog !== "current";
    result.adapter = { catalog: adapter.catalog, newSessionAdvised, hint: newSessionAdvised ? CATALOG_HINT : null };
  }
  return result;
}
const reports = ["committed", "verifying_after_exit", "candidate_verified", "launching_installer",
  "installer_started", "installer_exited", "installer_wait_failed", ...failures.keys()];

function phase(attempt, guardian, now) {
  let last;
  for (const row of guardian) {
    check(row.schema === 1 && typeof row.operation === "bigint" && row.operation <= U64 &&
      reports.includes(row.stage) && count(row.timeMs) && (row.code === null || count(row.code, 0xffffffff)) &&
      (!last || (row.operation === last.operation && row.timeMs >= last.timeMs &&
        reports.indexOf(row.stage) > reports.indexOf(last.stage) &&
        !failures.has(last.stage) && last.stage !== "installer_wait_failed")));
    if (row.stage === "launch_cancelled") check(row.code === 1223);
    if (row.stage === "launch_failed") check(row.code !== 1223);
    if (row.stage === "installer_failed") check(row.code !== 0);
    last = row;
  }
  const current = attempt?.steps.at(-1);
  if (!attempt?.target || attempt.ending !== null || current.progress !== "running" ||
      !["install", "first_start"].includes(current.step) || !current.startedMs ||
      attempt.steps.some(step => step.changedMs > now) || last?.timeMs > now) return "down";
  check(attempt.steps.slice(0, -1).every(step => step.progress === "done" && step.changedMs <= current.startedMs));

  if (current.step === "install" && last?.timeMs >= current.startedMs) {
    const code = failures.get(last.stage);
    if (code) {
      check(Object.hasOwn(ERRORS, code));
      attempt.ending = "failed";
      Object.assign(current, { progress: "failed", changedMs: last.timeMs, code });
      return "down";
    }
    if (last.stage === "installer_wait_failed" || (last.stage === "installer_exited" && last.code !== 0)) return "down";
  }
  return now - current.startedMs < 120_000 ? "restarting" : "down";
}

export async function readUpdateJournal(localRoot, nowMs = Date.now()) {
  try {
    check(count(nowMs) && typeof localRoot === "string" && isAbsolute(localRoot) &&
      resolve(localRoot) === localRoot && parse(localRoot).root !== localRoot &&
      !/^[\\/]{2}|[\0\r\n]/.test(localRoot));
    if (process.platform === "win32") check(/^[A-Za-z]:\\/.test(localRoot) && !localRoot.slice(2).includes(":"));
    const root = await stat(localRoot);
    check(root.isDirectory() && !relative(localRoot, await realpath(localRoot)));
    const folder = join(localRoot, "update-journal");
    const directory = await stat(folder);
    check(directory.isDirectory());
    const attempts = history(await readRows(folder, "update-attempts.jsonl", 64 * 1024, 32));
    const guardian = await readRows(folder, "guardian.jsonl", 8192, 16, true);
    check(same(directory, await stat(folder)) && same(root, await stat(localRoot)));
    return { phase: phase(attempts.at(-1), guardian, nowMs), attempts };
  } catch {
    return { phase: "down", attempts: [] };
  }
}
