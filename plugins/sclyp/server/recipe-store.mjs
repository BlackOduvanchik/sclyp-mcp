import { open, readdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const RECIPE_FILE = /^(r-[a-z0-9]{1,40})\.json$/;
const RECIPE_ID = /^r-[a-z0-9]{1,40}$/;
const MAX_RECIPE = 1_048_576;
const MAX_FOLDERS = 262_144;
const MAX_HISTORY = 20 * 1_048_576;

export function recipeStoreDir(env = process.env) {
  if (env.SCLYP_RECIPES_DIR) return env.SCLYP_RECIPES_DIR;
  const home = env.USERPROFILE || env.HOME || homedir();
  if (process.platform === "win32") return join(env.APPDATA || join(home, "AppData", "Roaming"), "app.sclyp.desktop", "recipes");
  if (process.platform === "darwin") return join(home, "Library", "Application Support", "app.sclyp.desktop", "recipes");
  return join(env.XDG_DATA_HOME || join(home, ".local", "share"), "app.sclyp.desktop", "recipes");
}

/** The file's text and SHA-256 revision, null when absent; refuses a file over `max` before reading it whole. */
async function readBounded(path, max, what) {
  let info;
  try { info = await stat(path); } catch (error) { if (error && error.code === "ENOENT") return null; throw error; }
  if (!info.isFile()) throw new Error(`RECIPE_INVALID: ${what} is not a regular file`);
  if (info.size > max) throw new Error(`RECIPE_INVALID: ${what} exceeds ${Math.round(max / 1024)} KiB`);
  const handle = await open(path, "r");
  try {
    const buffer = Buffer.alloc(Math.min(info.size, max) + 1);
    let length = 0;
    for (;;) { const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length); if (!bytesRead) break; length += bytesRead; if (length >= buffer.length) break; }
    if (length > max) throw new Error(`RECIPE_INVALID: ${what} exceeds ${Math.round(max / 1024)} KiB`);
    const bytes = buffer.subarray(0, length);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { text, revision: createHash("sha256").update(bytes).digest("hex") };
  } catch (error) {
    if (error instanceof TypeError) throw new Error(`RECIPE_INVALID: ${what} is not UTF-8 text`);
    throw error;
  } finally { await handle.close(); }
}

/** The store files in the shape native `nle_recipes_read_store` returns (no folder → an empty store). */
export async function readRecipeStoreFiles(dir = recipeStoreDir()) {
  let names;
  try { names = await readdir(dir); } catch (error) { if (error && error.code === "ENOENT") return { folders: null, recipes: [], unreadable: [] }; throw error; }
  const folders = await readBounded(join(dir, "folders.json"), MAX_FOLDERS, "the recipe folders");
  const recipes = []; const unreadable = [];
  for (const name of names.sort()) {
    const match = RECIPE_FILE.exec(name); if (!match) continue;
    try { const file = await readBounded(join(dir, name), MAX_RECIPE, "the recipe"); if (file) recipes.push({ id: match[1], ...file }); }
    catch (error) { unreadable.push({ id: match[1], error: String(error && error.message || error).replace(/^RECIPE_INVALID:\s*/, "") }); }
  }
  return { folders, recipes, unreadable };
}

/** History lines after `fromRevision` (raw JSON) as native `nle_recipe_history_read` returns them. */
export async function readRecipeHistoryFile(id, fromRevision, dir = recipeStoreDir()) {
  if (!RECIPE_ID.test(id)) throw new Error("RECIPE_INVALID: bad recipe id");
  const file = await readBounded(join(dir, "history", `${id}.jsonl`), MAX_HISTORY, "the recipe history");
  const read = { lines: [], compactedBefore: null };
  for (const line of (file?.text ?? "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    let value; try { value = JSON.parse(line); } catch { continue; }
    if (value && Number.isSafeInteger(value.compactedBefore)) { read.compactedBefore = value.compactedBefore; continue; }
    if (value && Number.isSafeInteger(value.revision) && value.revision > fromRevision) read.lines.push(line);
  }
  return read;
}
