import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { appLocalDataDir } from "./bridge-client.mjs";
import { RECIPE_LIMITS } from "./lib/recipe-core.mjs";
import { categories, cleanDescription, cleanTitle, formats, makeShopDraftLink, shopVideoMaxMs } from "./lib/recipe-shop.mjs";
import { readRecipeStoreFiles, recipeStoreDir } from "./recipe-store.mjs";

const properties = {
  recipe: { type: "string", minLength: 1, maxLength: RECIPE_LIMITS.title,
    description: "Exact local recipe title or r-id. Use the id when titles repeat." },
  handoff: { type: "boolean", description: "With name, category and format, return a local draft link for Open link in the Sclyp shop. The link contains the proposed public fields and a local recipe reference. Keep it private." },
  name: { type: "string", minLength: 3, maxLength: 60, description: "Proposed public title, without links or contacts." },
  description: { type: "string", maxLength: 180, description: "Optional public description, without links or contacts." },
  category: { type: "string", enum: categories },
  format: { type: "string", enum: formats },
  video: { type: "boolean", description: "With handoff:true, suggest adding a video preview. The author chooses a local file in Sclyp." },
  coverMs: { type: "integer", minimum: 0, maximum: shopVideoMaxMs - 1,
    description: "With video:true, suggest a cover frame in milliseconds from the start of the preview. Defaults to 0." },
};

export function libraryDirectory(env) {
  const dir = recipeStoreDir(env);
  const session = env.SCLYP_AGENT_BRIDGE_SESSION;
  if (env.SCLYP_RECIPES_DIR || !session) return dir;
  const root = dirname(appLocalDataDir(env));
  if (!isAbsolute(root) || !isAbsolute(session)) return;
  const parts = relative(root, session).split(sep);
  if (parts.length !== 3 || !/^app\.sclyp\.desktop(?:\.[a-zA-Z0-9][a-zA-Z0-9-]*)*$/.test(parts[0]) ||
      parts[1] !== "agent-bridge" || parts[2] !== "session.json") return;
  return join(dirname(dirname(dir)), parts[0], "recipes");
}

const fixes = {
  not_found: "Check the exact local title or id. Choose an active recipe outside the personal common layer.",
  ambiguous: "Choose one of the matching local recipes by id.",
  empty: "Choose a recipe with active rules of its own or inherited from a parent outside the common layer.",
  archivedParent: "Restore the archived parent in the library before preparing this variant.",
  personal: "Remove personal details and replace private references with inputs for the recipient.",
  dependency: "Restore missing parent rules and replace private dependencies with built-in resources or recipient inputs.",
  unsupported: "Use settings and references supported by the current shop format.",
  size: "Reduce the size of this version or split it into smaller, self-contained recipes.",
  invalid: "Check the selected revision in the recipe library and repair invalid rules or settings.",
  changed: "Review the latest revision and run the check again.",
  unavailable: "Restore local access to the recipe library and retry.",
  profile_mismatch: "Use the same Sclyp profile for the adapter and the local recipe library.",
  roundtrip_mismatch: "Review the affected rule and its dependencies. The copy changed after a test import.",
  command: "Describe the desired result. Replace scripts or calls with a registered tool link without arguments.",
  path: "Replace the local path with a description of the resource the recipient should supply.",
  tool: "Choose a registered Sclyp tool in Links and remove any arguments.",
  asset: "Use a built-in resource or define a supported input for the recipient.",
  memory: "Rewrite the rule so it works without private project memory.",
  document: "Replace the document reference with a reusable instruction free of private details.",
  settings: "Review the rule parameters, linked steps and variant settings in the library.",
  content: "Remove private details from the rule text, notes and checks.",
  contact: "Remove addresses and contacts. Check spacing between sentences that could look like a link.",
  example: "Replace footage-specific timecodes or examples with conditions for choosing a moment in new footage.",
};

function blocked(code, findings = [{ source: "selection", code }]) {
  const suggestions = {};
  const issues = findings.map(({ source, code, kind, step, location, link, extension, tool }) => {
    const reason = kind ?? code;
    suggestions[reason] = fixes[reason] ?? fixes.invalid;
    return { source, code, kind, step, location, link, extension, tool };
  });
  return { source: "files", ready: false, blocked: code, findings: issues, fixes: suggestions,
    nextStep: "Review the findings in Sclyp and rerun recipe_shop_prepare." };
}

const invalid = message => ({ report: { ok: false, code: "INVALID_ARGUMENTS", message } });

export async function prepareShopPublication(args, { env = process.env, readFiles = readRecipeStoreFiles } = {}) {
  if (!args || typeof args !== "object" || Array.isArray(args) || Object.keys(args).some(k => !Object.hasOwn(properties, k)) ||
      (args.handoff !== undefined && typeof args.handoff !== "boolean") ||
      typeof args.recipe !== "string" || !args.recipe.trim() || [...args.recipe].length > RECIPE_LIMITS.title ||
      /[\p{Cc}\u2028\u2029]/u.test(args.recipe)) return invalid("Supply an exact local recipe title or id and optional listing fields.");
  if ((args.video !== undefined && typeof args.video !== "boolean") || (args.video && !args.handoff)) {
    return invalid("To suggest a local video preview, use handoff:true and video:true. Choose the file in Sclyp.");
  }
  if (args.coverMs !== undefined && (!args.video || !Number.isSafeInteger(args.coverMs) ||
      args.coverMs < 0 || args.coverMs >= shopVideoMaxMs)) {
    return invalid(`Use coverMs with video:true and an integer from 0 to ${shopVideoMaxMs - 1}.`);
  }
  const metadata = {};
  if (Object.hasOwn(args, "name")) {
    try { metadata.name = cleanTitle(args.name); }
    catch { return invalid("Use a title of 3 to 60 characters without links or contact details."); }
  }
  if (Object.hasOwn(args, "description")) {
    try { metadata.description = cleanDescription(args.description.replace(/\r?\n/g, " ")); }
    catch { return invalid("Use a description up to 180 characters without links or contact details."); }
  }
  for (const field of ["category", "format"]) {
    if (!Object.hasOwn(args, field)) continue;
    if (!properties[field].enum.includes(args[field])) return invalid("Choose a supported " + field + ".");
    metadata[field] = args[field];
  }

  const recipeDir = libraryDirectory(env);
  if (!recipeDir) return { report: blocked("profile_mismatch") };
  const host = {
    readStore: () => readFiles(recipeDir),
    async writeRecipe() { throw new Error("Read-only recipe library."); },
  };
  let result;
  try {
    const { preflightShopRecipe } = await import("./lib/recipe-shop-preflight.mjs");
    result = await preflightShopRecipe(host, args.recipe);
  } catch {
    return { report: blocked("unavailable") };
  }
  if (!result.ready) return { report: blocked(result.blocked, result.findings) };
  const { id, revision, stages, items, checks, variants, bytes, coverBytes, transfer, requirements } = result;
  const remaining = ["name", "category", "format"].filter(key => !Object.hasOwn(metadata, key));
  const report = {
    source: "files", ready: true, id, revision, stages, items, checks, variants, bytes, coverBytes, transfer, requirements,
    metadata: Object.keys(metadata), remaining, findings: [],
    nextStep: (remaining.length ? "Complete the remaining listing fields. " : "") +
      "Review the text and inputs in Sclyp, choose the audience and confirm rights before submitting. Nothing was saved or sent.",
  };
  if (args.handoff && !remaining.length) {
    report.draftLink = makeShopDraftLink({ id, stamp: result.stamp, title: metadata.name,
      description: metadata.description ?? "", category: metadata.category, format: metadata.format,
      ...(args.video && { video: true, coverMs: args.coverMs ?? 0 }) });
    report.nextStep = "Paste draftLink into Open link in the Sclyp shop on this computer. " +
      (args.video ? `Use Add video to choose a local video and check the proposed cover at ${args.coverMs ?? 0} ms. ` : "") +
      "Review the content and confirm rights there. No recipe text was embedded. Nothing was saved or sent.";
  }
  return { report, package: result.package, metadata, recipeDir };
}

export const shopPrepareTools = [{
  name: "recipe_shop_prepare", readOnly: true,
  inputSchema: { type: "object", additionalProperties: false, properties, required: ["recipe"] },
  description: "Check a local recipe by exact title or id for the shop. Tests preparation and reimport in memory. " +
    "Ready means the recipe passed. Remaining lists required listing fields. Requirements are inputs for the recipient. " +
    "For a local draft include handoff:true, name, category, format and optional description. " +
    "Add video:true and optional coverMs to suggest a cover for a video the author chooses in Sclyp. " +
    "No media access, writes, network, publication or approval.",
  run: async (args, ctx) => (await prepareShopPublication(args, ctx)).report,
}];
