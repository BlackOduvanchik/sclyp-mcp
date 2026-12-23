// audit_speech_cuts: finds repeats and clipped words that Whisper hides, from the source audio energy at clip edges.
// Runs in the MCP process (read-only): transcript tokens come from the bridge, audio is decoded locally with ffmpeg.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, isAbsolute, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SAMPLE_RATE = 16_000;
const FRAME_US = 20_000;
const SPEECH_ABOVE_FLOOR_DB = 12;
const SPEECH_MIN_DB = -60;
const HYSTERESIS_DB = 4;
const MERGE_HOLE_US = 60_000;
const MIN_BURST_US = 40_000;
const HEAD_PRE_US = 300_000;
const TAIL_POST_US = 500_000;
const EDGE_TOLERANCE_US = 20_000;
const TOKEN_PAD_US = 80_000;
const UNCOVERED_MIN_US = 150_000;
const UNCOVERED_WARN_US = 300_000;
const LEADING_BURST_MAX_US = 150_000;
const WORD_JOIN_US = 60_000;
const SECOND_BURST_MIN_REMAINING_US = 80_000;
const CUT_IN_PAUSE_US = 40_000;
const CONTINUOUS_US = 50_000;
const FFMPEG_TIMEOUT_MS = 60_000;
const MEDIA_EXTENSIONS = new Set([".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4a", ".mp3", ".wav", ".flac"]);
const FFMPEG_ROOT = existsSync(new URL("./package.json", import.meta.url)) ? "../../src-tauri/resources/ffmpeg/" : "../ffmpeg/";
const BUNDLED_FFMPEG = fileURLToPath(new URL(FFMPEG_ROOT + "ffmpeg.exe", import.meta.url));
const BUNDLED_FFMPEG_UNIX = fileURLToPath(new URL(FFMPEG_ROOT + "ffmpeg", import.meta.url));
/** File name of the ffmpeg binary in user-facing messages. */
export const FFMPEG_BINARY = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";

export const DEFAULTS = { edgeWindowUs: 2_000_000, minGapUs: 150_000 };

/** Default long-word limit: 0.4 s + 0.1 s per letter (4 letters 0.8 s, 12 letters 1.6 s). Whisper stretches a token over a dropped repeat. */
export const defaultLongWordUs = (text) => 400_000 + 100_000 * Array.from(String(text)).filter((c) => /[\p{L}\p{N}]/u.test(c)).length;

/** 20 ms RMS in dBFS of mono s16le samples (Int16Array). */
export function rmsDbEnvelope(samples) {
  const frame = SAMPLE_RATE * FRAME_US / 1_000_000;
  const out = [];
  for (let i = 0; i + frame <= samples.length; i += frame) {
    let sum = 0;
    for (let j = i; j < i + frame; j++) sum += samples[j] * samples[j];
    out.push(Math.max(-100, 20 * Math.log10(Math.sqrt(sum / frame) / 32768 || 1e-5)));
  }
  return out;
}

/** Speech bursts [{startUs, endUs}] (relative to the window start; rawBursts = before merging holes) from a dB envelope: floor (10th percentile) + 12 dB with hysteresis, holes < 60 ms merged, bursts < 40 ms dropped. */
export function speechBursts(db) {
  if (!db.length) return { bursts: [], rawBursts: [], floorDb: null, speechDb: null };
  const floorDb = [...db].sort((a, b) => a - b)[Math.floor(db.length * 0.1)];
  const speechDb = Math.max(floorDb + SPEECH_ABOVE_FLOOR_DB, SPEECH_MIN_DB);
  const runs = [];
  let start = -1;
  for (let i = 0; i <= db.length; i++) {
    const on = i < db.length && (start < 0 ? db[i] >= speechDb : db[i] >= speechDb - HYSTERESIS_DB);
    if (on && start < 0) start = i;
    else if (!on && start >= 0) { runs.push([start * FRAME_US, i * FRAME_US]); start = -1; }
  }
  const merged = [];
  for (const run of runs) {
    const last = merged[merged.length - 1];
    if (last && run[0] - last[1] < MERGE_HOLE_US) last[1] = run[1]; else merged.push([...run]);
  }
  return { bursts: merged.filter(([s, e]) => e - s >= MIN_BURST_US).map(([startUs, endUs]) => ({ startUs, endUs })),
    rawBursts: runs.map(([startUs, endUs]) => ({ startUs, endUs })), floorDb, speechDb };
}

const round = (value) => Math.round(value);

/**
 * Pure analysis of one clip piece. `windows` = [{startUs, endUs, bursts:[{startUs,endUs}] (SOURCE time), rawBursts? (unmerged)}];
 * `clip` = {timelineStartUs, sourceStartUs, sourceDurationUs, speed, headIsCut, tailIsCut}; `tokens` = transcript tokens of the clip.
 * Returns flags with timeline time (atUs), source time (sourceUs), the word text, a reason code and severity (warn | info).
 */
export function analyzeClip({ clip, tokens, windows, minGapUs = DEFAULTS.minGapUs, longWordUs }) {
  const S = clip.sourceStartUs; const E = clip.sourceStartUs + clip.sourceDurationUs; const speed = clip.speed || 1;
  const timelineAt = (sourceUs) => round(clip.timelineStartUs + (sourceUs - S) / speed);
  const flags = []; const seen = new Set();
  const add = (flag) => {
    const key = `${flag.reason}:${flag.sourceUs}`;
    if (!seen.has(key)) { seen.add(key); flags.push({ atUs: timelineAt(flag.sourceUs), severity: "warn", ...flag }); }
  };
  const kept = tokens.filter((t) => t.sourceEndUs > S && t.sourceStartUs < E).sort((a, b) => a.sourceStartUs - b.sourceStartUs);
  const wordsAround = (a, b) => kept.filter((t) => t.sourceEndUs > a - 300_000 && t.sourceStartUs < b + 300_000).map((t) => t.text).join(" ");
  for (const win of windows) {
    const bursts = win.bursts; const raw = win.rawBursts ?? bursts;
    // The cut sits in a pause: no speech frame at the source start and the speech before it ended well earlier (a dip merged into one burst).
    const headInPause = !raw.some((b) => b.startUs <= S && S < b.endUs) && raw.filter((b) => b.endUs <= S).every((b) => b.endUs <= S - CUT_IN_PAUSE_US);
    for (const burst of bursts) {
      if (clip.headIsCut && !headInPause && burst.startUs < S - EDGE_TOLERANCE_US && burst.endUs > S + EDGE_TOLERANCE_US && S >= win.startUs && S < win.endUs) {
        add({ reason: "clipped-head", sourceUs: S, word: kept[0] ? kept[0].text : null, speechBeforeUs: round(S - burst.startUs),
          speechBeforeCapped: burst.startUs <= win.startUs, burst: { startUs: burst.startUs, endUs: burst.endUs } });
      }
      if (clip.tailIsCut && burst.startUs < E - EDGE_TOLERANCE_US && burst.endUs > E + EDGE_TOLERANCE_US && E > win.startUs && E <= win.endUs) {
        add({ reason: "clipped-tail", sourceUs: E, word: kept.length ? kept[kept.length - 1].text : null, speechContinuesUs: round(burst.endUs - E),
          speechContinuesCapped: burst.endUs >= win.endUs, burst: { startUs: burst.startUs, endUs: burst.endUs } });
      }
    }
    for (const [index, token] of kept.entries()) {
      const previous = kept[index - 1];
      if (token.sourceEndUs <= win.startUs || token.sourceStartUs >= win.endUs) continue;
      const inside = bursts.filter((b) => b.endUs > token.sourceStartUs && b.startUs < token.sourceEndUs);
      let split = false;
      for (let i = 0; i + 1 < inside.length; i++) {
        const gapUs = inside[i + 1].startUs - inside[i].endUs;
        // A leading burst that is only the end of the previous word, and a second burst that is the next word, are inter-word pauses.
        const leadsFromPrevious = i === 0 && inside[0].startUs <= token.sourceStartUs + WORD_JOIN_US
          && Math.min(inside[0].endUs, token.sourceEndUs) - Math.max(inside[0].startUs, token.sourceStartUs) < LEADING_BURST_MAX_US
          && previous && Math.abs(token.sourceStartUs - previous.sourceEndUs) <= WORD_JOIN_US;
        if (gapUs >= minGapUs && !leadsFromPrevious && inside[i].endUs > token.sourceStartUs && inside[i + 1].startUs <= token.sourceEndUs - SECOND_BURST_MIN_REMAINING_US) {
          split = true;
          add({ reason: "split-word", sourceUs: token.sourceStartUs, word: token.text, tokenSourceStartUs: token.sourceStartUs, tokenSourceEndUs: token.sourceEndUs,
            gapSourceUs: { startUs: inside[i].endUs, endUs: inside[i + 1].startUs }, secondBurstSourceUs: inside[i + 1].startUs,
            secondBurstAtUs: timelineAt(inside[i + 1].startUs), bursts: inside.map((b) => ({ startUs: b.startUs, endUs: b.endUs })) });
        }
      }
      const limit = longWordUs ?? defaultLongWordUs(token.text);
      if (!split && token.sourceEndUs - token.sourceStartUs > limit) {
        add({ reason: "long-word", severity: "info", sourceUs: token.sourceStartUs, word: token.text, durationUs: token.sourceEndUs - token.sourceStartUs, limitUs: limit });
      }
    }
    const covered = kept.map((t) => [t.sourceStartUs - TOKEN_PAD_US, t.sourceEndUs + TOKEN_PAD_US]);
    for (const burst of bursts) {
      let from = Math.max(burst.startUs, S); const to = Math.min(burst.endUs, E);
      if (to <= from) continue;
      const gaps = [];
      for (const [cs, ce] of covered) {
        if (ce <= from) continue;
        if (cs >= to) break;
        if (cs > from) gaps.push([from, Math.min(cs, to)]);
        from = Math.max(from, ce);
        if (from >= to) break;
      }
      if (from < to) gaps.push([from, to]);
      for (const [gs, ge] of gaps) {
        // A gap touching the clip edge is the clipped-head / clipped-tail case, not an unrecognized word.
        if (ge - gs < UNCOVERED_MIN_US || gs - S < EDGE_TOLERANCE_US || E - ge < EDGE_TOLERANCE_US) continue;
        const before = kept.length > 0 && ge <= kept[0].sourceStartUs + TOKEN_PAD_US;
        add({ reason: before ? "speech-before-first-word" : "uncovered-speech", severity: ge - gs < UNCOVERED_WARN_US ? "info" : "warn", sourceUs: gs, word: null, burst: { startUs: gs, endUs: ge }, wordsAround: wordsAround(gs, ge) });
      }
    }
  }
  return flags.sort((a, b) => a.atUs - b.atUs);
}

export function findFfmpeg(env = process.env, { platform = process.platform, exists = existsSync } = {}) {
  if (env.SCLYP_FFMPEG) return exists(env.SCLYP_FFMPEG) ? env.SCLYP_FFMPEG : null;
  if (platform === "win32") return exists(BUNDLED_FFMPEG) ? BUNDLED_FFMPEG : "ffmpeg"; // PATH fallback; a missing binary fails at spawn as UNAVAILABLE
  // macOS / Linux: the app's ffmpeg directory override, the repo resource, the installed app bundle, Homebrew, then PATH.
  const candidates = [env.SCLYP_FFMPEG_DIR ? posix.join(env.SCLYP_FFMPEG_DIR, "ffmpeg") : null, BUNDLED_FFMPEG_UNIX,
    "/Applications/Sclyp.app/Contents/Resources/ffmpeg/ffmpeg", "/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg"];
  return candidates.find((candidate) => candidate && exists(candidate)) ?? "ffmpeg";
}

/** Decodes [startUs, startUs+durationUs) of a media file to 16 kHz mono s16le; resolves {samples: Int16Array}. */
export function decodeWithFfmpeg(ffmpeg, file, startUs, durationUs) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(ffmpeg, ["-v", "error", "-nostdin", "-ss", (startUs / 1e6).toFixed(3), "-t", (durationUs / 1e6).toFixed(3), "-i", file,
      "-vn", "-ac", "1", "-ar", String(SAMPLE_RATE), "-f", "s16le", "-"], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const chunks = []; let errText = "";
    const timer = setTimeout(() => child.kill(), FFMPEG_TIMEOUT_MS);
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.on("data", (chunk) => { errText = (errText + chunk).slice(-500); });
    child.once("error", (error) => { clearTimeout(timer); reject(Object.assign(new Error(`ffmpeg could not start (${error.code || error.message}). Set SCLYP_FFMPEG to the path of ${FFMPEG_BINARY}.`), { code: "UNAVAILABLE" })); });
    child.once("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) { reject(Object.assign(new Error(`ffmpeg failed decoding the audio (exit ${code}): ${errText.trim()}`), { code: "UNAVAILABLE" })); return; }
      const bytes = Buffer.concat(chunks);
      const aligned = new Uint8Array(bytes.length - (bytes.length % 2)); aligned.set(bytes.subarray(0, aligned.length));
      resolvePromise({ samples: new Int16Array(aligned.buffer) });
    });
  });
}

/** Resolves an asset's media file: explicit `mediaPaths[assetId]`, else `<dir>/<fileName>` in `mediaDirs`. The bridge never exposes absolute paths. */
export async function resolveAssetFile(asset, { mediaPaths = {}, mediaDirs = [] }) {
  const candidates = [];
  if (mediaPaths[asset.id]) candidates.push(mediaPaths[asset.id]);
  if (asset.fileName) for (const dir of mediaDirs) candidates.push(join(dir, asset.fileName));
  for (const candidate of candidates) {
    if (!isAbsolute(candidate) || candidate.startsWith("\\\\") || !MEDIA_EXTENSIONS.has(extname(candidate).toLowerCase())) continue;
    try { if ((await stat(candidate)).isFile()) return resolve(candidate); } catch { /* try the next candidate */ }
  }
  return null;
}

/**
 * Whole audit. `data` = {clips: timeline clips, tokens: transcript tokens, assets: list_assets}; `decode(file, startUs, durationUs)` -> {samples}.
 * Returns {clips:[{clipId, assetId, timelineStartUs, flags}], summary:{flagged, checked}, unavailable?:[...]}.
 */
export async function auditSpeechCuts(data, options, { decode, resolveFile }) {
  const edgeWindowUs = options.edgeWindowUs ?? DEFAULTS.edgeWindowUs; const minGapUs = options.minGapUs ?? DEFAULTS.minGapUs;
  const byClip = new Map();
  for (const token of data.tokens) { if (!byClip.has(token.clipId)) byClip.set(token.clipId, []); byClip.get(token.clipId).push(token); }
  const wanted = options.clipIds ? new Set(options.clipIds) : null;
  const clips = data.clips.filter((c) => byClip.has(c.id) && (!wanted || wanted.has(c.id))).sort((a, b) => a.timelineStartUs - b.timelineStartUs);
  const assets = new Map(data.assets.map((a) => [a.id, a]));
  const files = new Map(); const result = []; const unavailable = []; let checked = 0;
  const continuous = (a, b) => a.trackId === b.trackId && a.assetId === b.assetId
    && Math.abs(a.timelineStartUs + a.durationUs - b.timelineStartUs) <= CONTINUOUS_US && Math.abs(a.sourceStartUs + a.sourceDurationUs - b.sourceStartUs) <= CONTINUOUS_US;
  for (const clip of clips) {
    if (!files.has(clip.assetId)) files.set(clip.assetId, await resolveFile(assets.get(clip.assetId) ?? { id: clip.assetId }));
    const file = files.get(clip.assetId);
    if (!file) { unavailable.push({ clipId: clip.id, assetId: clip.assetId, fileName: assets.get(clip.assetId)?.fileName ?? null }); continue; }
    const S = clip.sourceStartUs; const E = S + clip.sourceDurationUs;
    const spans = [[Math.max(0, S - HEAD_PRE_US), S + edgeWindowUs], [Math.max(0, E - edgeWindowUs), E + TAIL_POST_US]];
    const ranges = spans[0][1] >= spans[1][0] ? [[spans[0][0], spans[1][1]]] : spans;
    const windows = [];
    for (const [start, end] of ranges) {
      const { samples } = await decode(file, start, end - start);
      const { bursts, rawBursts } = speechBursts(rmsDbEnvelope(samples));
      windows.push({ startUs: start, endUs: start + Math.round(samples.length / SAMPLE_RATE * 1e6),
        bursts: bursts.map((b) => ({ startUs: b.startUs + start, endUs: b.endUs + start })),
        rawBursts: rawBursts.map((b) => ({ startUs: b.startUs + start, endUs: b.endUs + start })) });
    }
    const headIsCut = !data.clips.some((o) => o !== clip && continuous(o, clip));
    const tailIsCut = !data.clips.some((o) => o !== clip && continuous(clip, o));
    const flags = analyzeClip({ clip: { ...clip, headIsCut, tailIsCut }, tokens: byClip.get(clip.id), windows, minGapUs, longWordUs: options.longWordUs });
    checked++;
    result.push({ clipId: clip.id, assetId: clip.assetId, timelineStartUs: clip.timelineStartUs, flags });
  }
  return { clips: result, summary: { flagged: result.filter((c) => c.flags.length).length, checked }, ...(unavailable.length ? { unavailable } : {}) };
}
