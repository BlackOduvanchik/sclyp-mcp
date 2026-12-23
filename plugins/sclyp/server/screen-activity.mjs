// Read-only source-frame comparison for presentation capture gaps. All output is bounded and contains no media path.
import { spawn } from "node:child_process";

const WIDTH = 160; const HEIGHT = 90; const FRAME_BYTES = WIDTH * HEIGHT;
const SAMPLE_FPS = 10; const PIXEL_DELTA = 24; const CHANGE_FRACTION = 0.015;
const BIN_US = 150_000;

/** Decode the capture region, before presentation zoom/cursor compositing, into fixed grayscale frames. */
export function decodeScreenFrames(ffmpeg, file, window, onFrame) {
  return new Promise((resolve, reject) => {
    const { x, y, width, height } = window.captureRect;
    const crop = [x, y, width, height].every(value => Number.isSafeInteger(value) && value >= 0) && width > 0 && height > 0;
    if (!crop) { reject(new Error("Invalid capture region")); return; }
    const filter = `crop=${width}:${height}:${x}:${y},scale=${WIDTH}:${HEIGHT}:flags=bilinear,fps=${SAMPLE_FPS}`;
    const child = spawn(ffmpeg, ["-v", "error", "-nostdin", "-ss", (window.sourceStartUs / 1e6).toFixed(6),
      "-t", ((window.sourceEndUs - window.sourceStartUs) / 1e6).toFixed(6), "-i", file,
      "-an", "-vf", filter, "-pix_fmt", "gray", "-f", "rawvideo", "-"],
    { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const frames = []; let pending = Buffer.alloc(0); let err = "";
    const timer = setTimeout(() => child.kill(), 60_000);
    child.stdout.on("data", chunk => {
      pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
      let offset = 0;
      while (offset + FRAME_BYTES <= pending.length) {
        const frame = pending.subarray(offset, offset + FRAME_BYTES);
        if (onFrame) onFrame(frame); else frames.push(Buffer.from(frame));
        offset += FRAME_BYTES;
      }
      pending = pending.subarray(offset);
    });
    child.stderr.on("data", chunk => { err = (err + chunk).slice(-400); });
    child.once("error", error => { clearTimeout(timer); reject(error); });
    child.once("close", code => {
      clearTimeout(timer);
      if (code !== 0 || pending.length) { reject(new Error(code !== 0 ? `ffmpeg exited ${code}: ${err.trim()}` : "Incomplete decoded frame")); return; }
      resolve(frames);
    });
  });
}

const frameChangeFraction = (a, b) => {
  let changed = 0;
  for (let pixel = 0; pixel < FRAME_BYTES; pixel++) if (Math.abs(a[pixel] - b[pixel]) >= PIXEL_DELTA) changed++;
  return changed / FRAME_BYTES;
};
export function visualChange(frames) {
  let changedPairs = 0; let maxChangedFraction = 0;
  for (let i = 1; i < frames.length; i++) {
    const fraction = frameChangeFraction(frames[i - 1], frames[i]);
    maxChangedFraction = Math.max(maxChangedFraction, fraction);
    if (fraction >= CHANGE_FRACTION) changedPairs++;
  }
  return { sampledFrames: frames.length, comparedPairs: Math.max(0, frames.length - 1), changedPairs, maxChangedFraction: Math.round(maxChangedFraction * 1000) / 1000 };
}

export async function findScreenActivity(data, assets, options, { ffmpeg, resolveFile, decode = decodeScreenFrames }) {
  const byAsset = new Map(assets.map(asset => [asset.id, asset])); const files = new Map();
  const ranges = [];
  for (const range of data.ranges) {
    const pieces = []; const boundaries = [];
    for (const piece of [...range.pieces].sort((a, b) => a.startUs - b.startUs)) {
      if (!files.has(piece.assetId)) files.set(piece.assetId, await resolveFile(byAsset.get(piece.assetId) ?? { id: piece.assetId }, options));
      const file = files.get(piece.assetId); let sampledFrames = 0; let comparedPairs = 0; let changedPairs = 0; let maxChangedFraction = 0; let visualAvailable = Boolean(file);
      const changes = [];
      for (const window of piece.windows) {
        if (!file) break;
        let first = null; let last = null; let windowFrames = 0;
        if (piece.held) {
          // A freeze frame shows one picture for its whole span: decode it once; its first and last picture are that one
          // (two sampled frames, one compared pair, no change), and it meets its neighbours at its own timeline edges.
          try {
            const collected = [];
            const returned = await decode(ffmpeg, file, window, frame => collected.push(Buffer.from(frame)));
            const picture = collected[0] ?? (returned?.[0] ? Buffer.from(returned[0]) : null);
            if (!picture) { visualAvailable = false; continue; }
            sampledFrames += 2; comparedPairs += 1;
            boundaries.push({ atUs: piece.startUs, endUs: piece.endUs, first: picture, last: picture });
          } catch { visualAvailable = false; }
          continue;
        }
        try {
          const consume = frame => {
            if (!first) first = Buffer.from(frame);
            if (last) {
              const fraction = frameChangeFraction(last, frame);
              comparedPairs++; if (fraction >= CHANGE_FRACTION) changedPairs++;
              maxChangedFraction = Math.max(maxChangedFraction, fraction);
              changes.push({ atUs: piece.startUs + Math.round((window.sourceStartUs - piece.sourceStartUs + windowFrames * 1_000_000 / SAMPLE_FPS) / piece.speed), fraction });
            }
            last = Buffer.from(frame); windowFrames++; sampledFrames++;
          };
          const decoded = await decode(ffmpeg, file, window, consume);
          if (!windowFrames) for (const frame of decoded) consume(frame);
          if (!windowFrames) visualAvailable = false;
          boundaries.push({ atUs: piece.startUs + Math.round((window.sourceStartUs - piece.sourceStartUs) / piece.speed),
            endUs: piece.startUs + Math.round((window.sourceEndUs - piece.sourceStartUs) / piece.speed), first, last });
        } catch { visualAvailable = false; }
      }
      pieces.push({ clipId: piece.clipId, assetId: piece.assetId, startUs: piece.startUs, endUs: piece.endUs,
        cursor: piece.cursor, clicks: piece.clicks, changes, cursorSamples: piece.cursorSamples ?? [],
        visual: { available: visualAvailable && sampledFrames > 0, sampledFrames, comparedPairs, changedPairs,
          maxChangedFraction: Math.round(maxChangedFraction * 1000) / 1000 } });
    }
    let boundaryPairs = 0; let boundaryChanges = 0; let boundaryFraction = 0; let boundaryAvailable = true;
    const boundaryEvents = [];
    const ordered = boundaries.sort((a, b) => a.atUs - b.atUs);
    for (let index = 1; index < ordered.length; index++) {
      const previous = ordered[index - 1]; const next = ordered[index];
      if (next.atUs > previous.endUs + 34_000 || !previous.last || !next.first) { boundaryAvailable = false; continue; }
      const fraction = frameChangeFraction(previous.last, next.first);
      boundaryEvents.push({ atUs: next.atUs, fraction });
      boundaryPairs++; if (fraction >= CHANGE_FRACTION) boundaryChanges++;
      boundaryFraction = Math.max(boundaryFraction, fraction);
    }
    const clicks = pieces.flatMap(piece => piece.clicks).sort((a, b) => a.atUs - b.atUs);
    const cursorDistance = Math.round(pieces.reduce((sum, piece) => sum + piece.cursor.distance, 0) * 1000) / 1000;
    const changedPairs = pieces.reduce((sum, piece) => sum + piece.visual.changedPairs, 0) + boundaryChanges;
    let coveredThrough = range.startUs;
    for (const piece of [...pieces].sort((a, b) => a.startUs - b.startUs)) if (piece.startUs <= coveredThrough) coveredThrough = Math.max(coveredThrough, piece.endUs);
    const covered = coveredThrough >= range.endUs;
    const sampledFrames = pieces.reduce((sum, piece) => sum + piece.visual.sampledFrames, 0);
    const visualAvailable = !range.reason && covered && boundaryAvailable && sampledFrames >= 2 && pieces.every(piece => piece.visual.available);
    // Keep the report compact while retaining change onset and cursor movement inside one broad gap.
    const bins = [];
    for (let fromUs = range.startUs; fromUs < range.endUs; fromUs += BIN_US) {
      const toUs = Math.min(range.endUs, fromUs + BIN_US);
      const changesInBin = [...boundaryEvents, ...pieces.flatMap(piece => piece.changes)].filter(change => change.atUs >= fromUs && change.atUs < toUs);
      let cursorDistance = 0;
      for (const piece of pieces) for (let index = 1; index < piece.cursorSamples.length; index++) {
        const prior = piece.cursorSamples[index - 1], current = piece.cursorSamples[index];
        if (current.atUs >= fromUs && current.atUs < toUs && prior.visible && current.visible)
          cursorDistance += Math.hypot(current.x - prior.x, current.y - prior.y);
      }
      bins.push({ fromUs, toUs, visualAvailable: visualAvailable && changesInBin.length > 0,
        changeFraction: Math.round(Math.max(0, ...changesInBin.map(change => change.fraction)) * 1000) / 1000,
        cursorDistance: Math.round(cursorDistance * 1000) / 1000 });
    }
    const action = clicks.length > 0 || cursorDistance >= 0.03 || changedPairs > 0;
    const durationUs = range.endUs - range.startUs;
    const classification = action ? (durationUs >= 2_000_000 ? "long_action" : "action") : visualAvailable ? "idle" : "unknown";
    ranges.push({ startUs: range.startUs, endUs: range.endUs, ...(range.candidateId ? { candidateId: range.candidateId } : {}),
      ...(range.reason ? { reason: range.reason } : {}),
      classification, ...(classification === "long_action" ? { suggestedSpeed: Math.min(4, Math.max(2, Math.ceil(durationUs / 1_500_000))) } : {}),
      cursor: { distance: cursorDistance, speedPerSecond: Math.round(cursorDistance * 1e9 / durationUs) / 1000 }, clicks, bins,
      visual: { available: visualAvailable, sampledFrames, comparedPairs: pieces.reduce((sum, piece) => sum + piece.visual.comparedPairs, boundaryPairs), changedPairs,
        maxChangedFraction: Math.max(boundaryFraction, 0, ...pieces.map(piece => piece.visual.maxChangedFraction)) },
      pieces: pieces.map(({ changes, cursorSamples, ...piece }) => piece) });
  }
  return { revision: data.revision, ranges };
}
