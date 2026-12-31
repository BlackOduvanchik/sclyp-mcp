var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

function studioLayoutDigest(params, requireTechnique = true) {
  if (!params || requireTechnique && (!params["tech.group"] || !params["tech.variant"])) return null;
  const count = Object.keys(params).filter((k) => k.startsWith("studio.layout.")).length;
  if (!count || count > RECIPE_LIMITS.params) return null;
  let data = "";
  for (let i = 1; i <= count; i++) {
    const part = params["studio.layout." + i];
    if (typeof part !== "string" || !part || part.length > RECIPE_LIMITS.paramValue) return null;
    data += part;
  }
  const parts = /^v1\.([0-9a-f]{64})\.([A-Za-z0-9_-]+)$/.exec(data);
  return parts && recipeSha256(parts[2]) === parts[1] ? parts[1] : null;
}
function exactKeys(value, path, required, optional = [], fault = bad) {
  if (!isRecord(value)) return fault(`${path} must be an object`);
  for (const key of required) if (!own(value, key)) fault(`${path}.${key} is required`);
  if (fault !== broken) {
    for (const key of Object.keys(value)) if (!required.includes(key) && !optional.includes(key)) fault(`${path} has an unknown key: ${key.slice(0, 64)}`);
  }
  return value;
}
function text(value, path, max, options = {}) {
  const fault = options.fault ?? bad;
  const min = options.min ?? 1;
  if (typeof value !== "string") return fault(`${path} must be a string`);
  const length = chars(value);
  if (length < min || length > max) return fault(`${path} must have ${min}…${max} characters`);
  if ((options.multiline ? CONTROL : CONTROL_LINE).test(value)) return fault(`${path} must not hold control characters`);
  if (min > 0 && !value.trim()) return fault(`${path} must not be blank`);
  return value;
}
function list(value, path, max, each, fault = bad) {
  if (!Array.isArray(value) || value.length > max) return fault(`${path} must be an array of at most ${max} entries`);
  return value.map((item, index) => each(item, `${path}[${index}]`));
}
function recipeCanonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(recipeCanonicalJson).join(",")}]`;
  if (isRecord(value)) return `{${Object.keys(value).filter((key) => value[key] !== void 0).sort().map((key) => `${JSON.stringify(key)}:${recipeCanonicalJson(value[key])}`).join(",")}}`;
  return JSON.stringify(value);
}
function setOwn(object3, key, value) {
  Object.defineProperty(object3, key, { value, enumerable: true, writable: true, configurable: true });
}
function compact(value) {
  const result = {};
  for (const key of Object.keys(value)) if (value[key] !== void 0) setOwn(result, key, value[key]);
  const kept = keptOf(value);
  if (kept) result[KEPT] = kept;
  return result;
}
function keptOf(value) {
  return typeof value === "object" && value !== null ? value[KEPT] : void 0;
}
function keepUnknown(parsed, raw, known2, links2 = []) {
  const keys = [];
  let anchor = null;
  for (const key of Object.keys(raw)) {
    if (known2.includes(key)) anchor = key;
    else keys.push([anchor, key, raw[key]]);
  }
  if (!keys.length && !links2.length) return parsed;
  const kept = { ...keys.length ? { keys } : {}, ...links2.length ? { links: links2 } : {} };
  parsed[KEPT] = kept;
  return parsed;
}
function restoreUnknown(ordered, kept) {
  if (!kept) return ordered;
  if (kept.links?.length && Array.isArray(ordered.links)) {
    const links2 = [...ordered.links];
    for (const [index, link] of kept.links) links2.splice(Math.min(index, links2.length), 0, link);
    ordered = { ...ordered, links: links2 };
  }
  if (!kept.keys?.length) return ordered;
  const result = {};
  const after = (anchor) => {
    for (const [at, key, value] of kept.keys) if (at === anchor && !own(ordered, key)) setOwn(result, key, value);
  };
  after(null);
  for (const key of Object.keys(ordered)) {
    setOwn(result, key, ordered[key]);
    after(key);
  }
  for (const [at, key, value] of kept.keys) if (at !== null && !own(ordered, at) && !own(result, key)) setOwn(result, key, value);
  return result;
}
function fileValue(value) {
  if (Array.isArray(value)) return value.map(fileValue);
  if (!isRecord(value)) return value;
  const out = {};
  for (const key of Object.keys(value)) if (value[key] !== void 0) setOwn(out, key, fileValue(value[key]));
  return restoreUnknown(out, keptOf(value));
}
function recipeSha256(input) {
  const bytes = [];
  for (const symbol of input) {
    let code = symbol.codePointAt(0);
    if (code >= 55296 && code <= 57343) code = 65533;
    if (code < 128) bytes.push(code);
    else if (code < 2048) bytes.push(192 | code >> 6, 128 | code & 63);
    else if (code < 65536) bytes.push(224 | code >> 12, 128 | code >> 6 & 63, 128 | code & 63);
    else bytes.push(240 | code >> 18, 128 | code >> 12 & 63, 128 | code >> 6 & 63, 128 | code & 63);
  }
  const K = [
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ];
  const h = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
  const bitLength = bytes.length * 8;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let shift = 56; shift >= 0; shift -= 8) bytes.push(shift >= 32 ? Math.floor(bitLength / 2 ** shift) & 255 : bitLength >>> shift & 255);
  const w = new Array(64);
  const rotr = (x, n) => x >>> n | x << 32 - n;
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = (bytes[offset + i * 4] << 24 | bytes[offset + i * 4 + 1] << 16 | bytes[offset + i * 4 + 2] << 8 | bytes[offset + i * 4 + 3]) >>> 0;
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] >>> 0;
      const t2 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + (a & b ^ a & c ^ b & c) >>> 0;
      k = g;
      g = f;
      f = e;
      e = d + t1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 >>> 0;
    }
    h[0] = h[0] + a >>> 0;
    h[1] = h[1] + b >>> 0;
    h[2] = h[2] + c >>> 0;
    h[3] = h[3] + d >>> 0;
    h[4] = h[4] + e >>> 0;
    h[5] = h[5] + f >>> 0;
    h[6] = h[6] + g >>> 0;
    h[7] = h[7] + k >>> 0;
  }
  return h.map((value) => value.toString(16).padStart(8, "0")).join("");
}
function parseAuthor(value, path, fault = bad) {
  if (!isRecord(value)) return fault(`${path} must be an object`);
  if (value.kind === "user" || value.kind === "system") {
    exactKeys(value, path, ["kind"], [], fault);
    return withUnknown({ kind: value.kind }, value, ["kind"]);
  }
  const agent = exactKeys(value, path, ["kind", "client", "session"], ["label"], fault);
  if (agent.kind !== "agent") return fault(`${path}.kind must be user, agent or system`);
  return withUnknown(compact({
    kind: "agent",
    client: text(agent.client, `${path}.client`, RECIPE_LIMITS.client, { fault }),
    session: text(agent.session, `${path}.session`, RECIPE_LIMITS.session, { fault }),
    label: agent.label === void 0 ? void 0 : text(agent.label, `${path}.label`, RECIPE_LIMITS.label, { fault })
  }), agent, ["kind", "client", "session", "label"]);
}
function parseLegacy(value, path, fault = bad) {
  const legacy2 = exactKeys(value, path, ["file", "sha256", "lines"], [], fault);
  const lines = Array.isArray(legacy2.lines) && legacy2.lines.length === 2 ? legacy2.lines : fault(`${path}.lines must be [first, last]`);
  const first = integer(lines[0], `${path}.lines[0]`, 1, 1e6, fault);
  const last = integer(lines[1], `${path}.lines[1]`, first, 1e6, fault);
  return withUnknown({ file: text(legacy2.file, `${path}.file`, RECIPE_LIMITS.legacyFile, { fault }), sha256: matching(legacy2.sha256, `${path}.sha256`, HASH_PATTERN, fault), lines: [first, last] }, legacy2, ["file", "sha256", "lines"]);
}
function parseSource(value, path, fault = bad) {
  const source = exactKeys(value, path, ["kind", "date", "author"], ["quote", "video", "legacy"], fault);
  return withUnknown(compact({
    kind: oneOf(source.kind, `${path}.kind`, ["user", "agent"], fault),
    quote: source.quote === void 0 ? void 0 : text(source.quote, `${path}.quote`, RECIPE_LIMITS.quote, { multiline: true, fault }),
    date: matching(source.date, `${path}.date`, DATE_PATTERN, fault),
    video: source.video === void 0 ? void 0 : text(source.video, `${path}.video`, RECIPE_LIMITS.video, { fault }),
    author: parseAuthor(source.author, `${path}.author`, fault),
    legacy: source.legacy === void 0 ? void 0 : parseLegacy(source.legacy, `${path}.legacy`, fault)
  }), source, ["kind", "date", "author", "quote", "video", "legacy"]);
}
function parseConfirmation(value, path, fault = bad) {
  const confirmation = exactKeys(value, path, ["date", "author"], ["quote", "video"], fault);
  return withUnknown(compact({
    quote: confirmation.quote === void 0 ? void 0 : text(confirmation.quote, `${path}.quote`, RECIPE_LIMITS.quote, { multiline: true, fault }),
    date: matching(confirmation.date, `${path}.date`, DATE_PATTERN, fault),
    video: confirmation.video === void 0 ? void 0 : text(confirmation.video, `${path}.video`, RECIPE_LIMITS.video, { fault }),
    author: parseAuthor(confirmation.author, `${path}.author`, fault)
  }), confirmation, ["date", "author", "quote", "video"]);
}
function parseParams(value, path, fault = bad) {
  if (!isRecord(value)) return fault(`${path} must be an object`);
  const keys = Object.keys(value);
  if (keys.length > RECIPE_LIMITS.params) fault(`${path} holds at most ${RECIPE_LIMITS.params} keys`);
  const params = {};
  for (const key of keys) {
    matching(key, `${path} key`, PARAM_KEY_PATTERN, fault);
    const item = value[key];
    if (key === "__proto__") fault(`${path} key __proto__ is not allowed; name the param differently`);
    params[key] = typeof item === "boolean" ? item : typeof item === "number" ? finite(item, `${path}.${key}`, fault) : text(item, `${path}.${key}`, RECIPE_LIMITS.paramValue, { min: 0, fault });
  }
  return params;
}
function parseCheck(value, path, fault = bad) {
  const check = exactKeys(value, path, ["text"], ["evidence"], fault);
  const evidence = check.evidence === void 0 ? [] : list(check.evidence, `${path}.evidence`, RECIPE_EVIDENCE_KINDS.length, (kind, at) => oneOf(kind, at, RECIPE_EVIDENCE_KINDS, fault), fault);
  unique(evidence, `${path}.evidence`, fault);
  return withUnknown({ text: text(check.text, `${path}.text`, RECIPE_LIMITS.checkText, { multiline: true, fault }), evidence }, check, ["text", "evidence"]);
}
function parseLink(value, path, fault = bad) {
  const link = exactKeys(value, path, ["kind", "ref"], ["note"], fault);
  const kind = oneOf(link.kind, `${path}.kind`, RECIPE_LINK_KINDS, fault);
  const ref = kind === "mcp-tool" ? matching(link.ref, `${path}.ref`, RECIPE_TOOL_NAME_PATTERN, fault) : text(link.ref, `${path}.ref`, RECIPE_LIMITS.linkRef, { fault });
  if (link.note !== void 0 && kind !== "external") fault(`${path}.note is for external links`);
  return withUnknown(compact({ kind, ref, note: link.note === void 0 ? void 0 : text(link.note, `${path}.note`, RECIPE_LIMITS.linkNote, { fault }) }), link, ["kind", "ref", "note"]);
}
function parseStoredLinks(value, path, fault) {
  const links2 = [];
  const unknown = [];
  list(value, path, RECIPE_LIMITS.links, (link, at) => {
    if (isRecord(link) && typeof link.kind === "string" && !RECIPE_LINK_KINDS.includes(link.kind)) unknown.push([links2.length + unknown.length, link]);
    else links2.push(parseLink(link, at, fault));
  }, fault);
  return { links: links2, unknown };
}
function parseItem(value, path, fault = broken) {
  const item = exactKeys(value, path, ITEM_KEYS, ITEM_OPTIONAL, fault);
  const status = oneOf(item.status, `${path}.status`, RECIPE_STATUSES, fault);
  const links2 = parseStoredLinks(item.links, `${path}.links`, fault);
  const supersedes = list(item.supersedes, `${path}.supersedes`, 50, (id2, at) => typeof id2 === "string" && (RECIPE_ITEM_ID_PATTERN.test(id2) || ITEM_REF_PATTERN.test(id2)) ? id2 : fault(`${at} must be an item id`), fault);
  return keepUnknown(compact({
    id: matching(item.id, `${path}.id`, RECIPE_ITEM_ID_PATTERN, fault),
    rev: integer(item.rev, `${path}.rev`, 1, Number.MAX_SAFE_INTEGER, fault),
    type: oneOf(item.type, `${path}.type`, RECIPE_ITEM_TYPES, fault),
    stage: matching(item.stage, `${path}.stage`, RECIPE_STAGE_ID_PATTERN, fault),
    section: item.section === void 0 ? void 0 : text(item.section, `${path}.section`, RECIPE_LIMITS.section, { fault }),
    order: finite(item.order, `${path}.order`, fault),
    text: text(item.text, `${path}.text`, RECIPE_LIMITS.text, { multiline: true, fault }),
    reason: item.reason === void 0 ? void 0 : text(item.reason, `${path}.reason`, RECIPE_LIMITS.reason, { multiline: true, fault }),
    params: item.params === void 0 ? void 0 : parseParams(item.params, `${path}.params`, fault),
    check: item.check === void 0 ? void 0 : parseCheck(item.check, `${path}.check`, fault),
    links: links2.links,
    source: parseSource(item.source, `${path}.source`, fault),
    status,
    confirmedVia: item.confirmedVia === void 0 ? void 0 : oneOf(item.confirmedVia, `${path}.confirmedVia`, ["user", "agent-quote"], fault),
    confirmation: item.confirmation === void 0 ? void 0 : parseConfirmation(item.confirmation, `${path}.confirmation`, fault),
    supersedes,
    supersededBy: item.supersededBy === void 0 ? void 0 : matching(item.supersededBy, `${path}.supersededBy`, RECIPE_ITEM_ID_PATTERN, fault),
    overrides: item.overrides === void 0 ? void 0 : matching(item.overrides, `${path}.overrides`, ITEM_REF_PATTERN, fault),
    retiredReason: item.retiredReason === void 0 ? void 0 : text(item.retiredReason, `${path}.retiredReason`, RECIPE_LIMITS.reason, { multiline: true, fault }),
    needsReview: item.needsReview === void 0 ? void 0 : flag(item.needsReview, `${path}.needsReview`, fault),
    createdAt: isoTime(item.createdAt, `${path}.createdAt`, fault),
    updatedAt: isoTime(item.updatedAt, `${path}.updatedAt`, fault)
  }), item, [...ITEM_KEYS, ...ITEM_OPTIONAL], links2.unknown);
}
function parseStages(value, path, fault = bad) {
  const stages = list(value, path, RECIPE_LIMITS.stages, (stage2, at) => {
    const entry = exactKeys(stage2, at, ["id", "title"], ["order"], fault);
    return withUnknown({
      id: matching(entry.id, `${at}.id`, RECIPE_STAGE_ID_PATTERN, fault),
      title: text(entry.title, `${at}.title`, RECIPE_LIMITS.stageTitle, { fault }),
      order: entry.order === void 0 ? 0 : finite(entry.order, `${at}.order`, fault)
    }, entry, ["id", "title", "order"]);
  }, fault);
  unique(stages.map((stage2) => stage2.id), path, fault);
  return stages;
}
function parseRecipeText(source, id2) {
  let value;
  try {
    value = JSON.parse(source.charCodeAt(0) === 65279 ? source.slice(1) : source);
  } catch {
    return broken(`recipe ${id2 ?? ""} is not JSON`.replace("  ", " "));
  }
  return parseRecipeValue(value, id2);
}
function parseRecipeValue(value, id2) {
  const fault = broken;
  const recipe = exactKeys(value, "recipe", RECIPE_KEYS, ["autoLegacySlugs", "agentLegacySlugs", "shopOrigin", "shopSource"], fault);
  if (recipe.schema !== 1) fault("recipe.schema must be 1");
  const recipeId = matching(recipe.id, "recipe.id", RECIPE_ID_PATTERN, fault);
  if (id2 !== void 0 && recipeId !== id2) fault(`recipe.id ${recipeId} does not match its file ${id2}`);
  const items = list(recipe.items, "recipe.items", RECIPE_LIMITS.items, (item, at) => parseItem(item, at, fault), fault);
  unique(items.map((item) => item.id), "recipe.items", fault);
  const legacySlugs = parseLegacySlugs(recipe.legacySlugs, "recipe.legacySlugs", fault);
  const autoLegacySlugs = recipe.autoLegacySlugs === void 0 ? [] : parseLegacySlugs(recipe.autoLegacySlugs, "recipe.autoLegacySlugs", fault).filter((slug) => legacySlugs.includes(slug));
  const agentLegacySlugs = recipe.agentLegacySlugs === void 0 ? [] : parseLegacySlugs(recipe.agentLegacySlugs, "recipe.agentLegacySlugs", fault).filter((slug) => legacySlugs.includes(slug) && !autoLegacySlugs.includes(slug));
  const origin = recipe.shopOrigin;
  const shopOrigin = isRecord(origin) && origin.copyId === recipeId && typeof origin.cardId === "string" && /^[a-z0-9_-]{1,64}$/i.test(origin.cardId) && typeof origin.version === "number" && Number.isSafeInteger(origin.version) && origin.version >= 0 ? { cardId: origin.cardId, version: origin.version, copyId: recipeId } : void 0;
  return withUnknown({
    ...shopOrigin && { shopOrigin },
    ...typeof recipe.shopSource === "string" && /^[a-z0-9_-]{1,64}$/i.test(recipe.shopSource) && { shopSource: recipe.shopSource },
    schema: 1,
    id: recipeId,
    slug: matching(recipe.slug, "recipe.slug", RECIPE_SLUG_PATTERN, fault),
    title: text(recipe.title, "recipe.title", RECIPE_LIMITS.title, { fault }),
    description: text(recipe.description, "recipe.description", RECIPE_LIMITS.description, { min: 0, multiline: true, fault }),
    folderId: recipe.folderId === null ? null : matching(recipe.folderId, "recipe.folderId", RECIPE_FOLDER_ID_PATTERN, fault),
    extends: recipe.extends === null ? null : matching(recipe.extends, "recipe.extends", RECIPE_ID_PATTERN, fault),
    tags: parseTags(recipe.tags, "recipe.tags", fault),
    legacySlugs,
    ...autoLegacySlugs.length ? { autoLegacySlugs } : {},
    ...agentLegacySlugs.length ? { agentLegacySlugs } : {},
    stages: parseStages(recipe.stages, "recipe.stages", fault),
    items,
    revision: integer(recipe.revision, "recipe.revision", 1, Number.MAX_SAFE_INTEGER, fault),
    createdAt: isoTime(recipe.createdAt, "recipe.createdAt", fault),
    updatedAt: isoTime(recipe.updatedAt, "recipe.updatedAt", fault),
    archived: flag(recipe.archived, "recipe.archived", fault)
  }, recipe, RECIPE_KEYS, ["autoLegacySlugs", "agentLegacySlugs", "shopOrigin", "shopSource"]);
}
function assertRecipeWritable(recipe, tooLarge = "The recipe would exceed 1 MiB") {
  const text3 = serializeRecipe(recipe);
  if (utf8Length(text3) > RECIPE_LIMITS.recipeBytes) fail("RECIPE_LIMIT", tooLarge);
  try {
    parseRecipeText(text3, recipe.id);
  } catch (cause) {
    fail("RECIPE_WRITE_INVALID", `${recipe.slug} would be written as a file this Sclyp cannot read back (${cause instanceof Error ? cause.message : String(cause)}); nothing was written`);
  }
  return text3;
}
function orderedRecipe(recipe) {
  const ordered = {};
  for (const key of RECIPE_KEYS) {
    ordered[key] = key === "items" ? recipe.items.map(orderedItem) : fileValue(recipe[key]);
    if (key === "legacySlugs" && recipe.autoLegacySlugs?.length) ordered.autoLegacySlugs = recipe.autoLegacySlugs;
    if (key === "legacySlugs" && recipe.agentLegacySlugs?.length) ordered.agentLegacySlugs = recipe.agentLegacySlugs;
  }
  if (recordedShopCard(recipe)) ordered.shopOrigin = recipe.shopOrigin;
  if (recipe.shopSource) ordered.shopSource = recipe.shopSource;
  return restoreUnknown(ordered, keptOf(recipe));
}
function orderedItem(item) {
  const ordered = {};
  for (const key of [
    "id",
    "rev",
    "type",
    "stage",
    "section",
    "order",
    "text",
    "reason",
    "params",
    "check",
    "links",
    "source",
    "status",
    "confirmedVia",
    "confirmation",
    "supersedes",
    "supersededBy",
    "overrides",
    "retiredReason",
    "needsReview",
    "createdAt",
    "updatedAt"
  ]) if (item[key] !== void 0) ordered[key] = fileValue(item[key]);
  return restoreUnknown(ordered, keptOf(item));
}
function parseRecipeFoldersText(source) {
  let value;
  try {
    value = JSON.parse(source.charCodeAt(0) === 65279 ? source.slice(1) : source);
  } catch {
    return broken("folders.json is not JSON");
  }
  const fault = broken;
  const file = exactKeys(value, "folders", ["version", "revision", "folders"], ["confirmPolicy"], fault);
  if (file.version !== 1) fault("folders.version must be 1");
  const folders = list(file.folders, "folders.folders", RECIPE_LIMITS.folders, (folder, at) => {
    const entry = exactKeys(folder, at, ["id", "name", "parentId", "order"], [], fault);
    return withUnknown({
      id: matching(entry.id, `${at}.id`, RECIPE_FOLDER_ID_PATTERN, fault),
      name: text(entry.name, `${at}.name`, RECIPE_LIMITS.folderName, { fault }),
      parentId: entry.parentId === null ? null : matching(entry.parentId, `${at}.parentId`, RECIPE_FOLDER_ID_PATTERN, fault),
      order: finite(entry.order, `${at}.order`, fault)
    }, entry, ["id", "name", "parentId", "order"]);
  }, fault);
  unique(folders.map((folder) => folder.id), "folders.folders", fault);
  return withUnknown(compact({
    version: 1,
    revision: integer(file.revision, "folders.revision", 0, Number.MAX_SAFE_INTEGER, fault),
    confirmPolicy: file.confirmPolicy === void 0 ? void 0 : oneOf(file.confirmPolicy, "folders.confirmPolicy", RECIPE_CONFIRM_POLICIES, fault),
    folders
  }), file, ["version", "revision", "folders", "confirmPolicy"]);
}
function loadRecipeStore(files) {
  const unreadable = [...files.unreadable ?? []];
  const recipes = [];
  for (const file of files.recipes) {
    try {
      recipes.push({ recipe: parseRecipeText(file.text, file.id), fileRevision: file.revision });
    } catch (error) {
      if (!(error instanceof RecipeError)) throw error;
      unreadable.push({ id: file.id, error: error.message });
    }
  }
  const slugs =  new Map();
  for (const entry of [...recipes].sort((a, b) => a.recipe.createdAt.localeCompare(b.recipe.createdAt) || (a.recipe.id < b.recipe.id ? -1 : 1))) {
    if (!slugs.has(entry.recipe.slug)) slugs.set(entry.recipe.slug, entry);
  }
  const usable = recipes.filter((entry) => slugs.get(entry.recipe.slug) === entry);
  const duplicates = recipes.filter((entry) => slugs.get(entry.recipe.slug) !== entry);
  for (const entry of duplicates) unreadable.push({ id: entry.recipe.id, error: `slug ${entry.recipe.slug} is also used by ${slugs.get(entry.recipe.slug).recipe.id}, created first; rename this one: recipe_edit {recipe:"${entry.recipe.id}", expectedRevision:${entry.recipe.revision}, ops:[{op:"meta", slug:"<a free slug>"}]}` });
  return {
    folders: files.folders ? parseRecipeFoldersText(files.folders.text) : EMPTY_FOLDERS,
    foldersRevision: files.folders?.revision ?? "absent",
    recipes: usable,
    unreadable,
    duplicates
  };
}
function recipeEntry(store, handle) {
  const found = store.recipes.find((entry) => entry.recipe.slug === handle) ?? store.recipes.find((entry) => entry.recipe.id === handle) ?? store.duplicates?.find((entry) => entry.recipe.id === handle);
  return found ?? fail("NOT_FOUND", `No recipe "${handle.slice(0, 80)}". Recipes: ${store.recipes.map((entry) => entry.recipe.slug).sort().join(", ") || "none"} (recipes_list)`);
}
function recipeIndex(store) {
  let index = recipeIndexes.get(store);
  if (!index) {
    index = new Map(store.recipes.map((entry) => [entry.recipe.id, entry.recipe]));
    recipeIndexes.set(store, index);
  }
  return index;
}
function extendsChain(store, leaf, parentOf = (recipe) => recipe.extends, admitDuplicates = false) {
  const chain = [leaf];
  for (let parentId = parentOf(leaf); parentId !== null; ) {
    if (chain.some((recipe) => recipe.id === parentId)) return fail("RECIPE_EXTENDS_CYCLE", `Recipe ${leaf.slug} extends itself through ${chain.map((recipe) => recipe.slug).join(" → ")}`);
    const duplicate = store.duplicates?.find((entry) => entry.recipe.id === parentId)?.recipe;
    const parent = byId(store, parentId) ?? (admitDuplicates ? duplicate : void 0) ?? (duplicate ? fail("RECIPE_PARENT_MISSING", `Recipe ${chain[chain.length - 1].slug} extends ${parentId}, which lost its slug ${duplicate.slug} to a recipe created first (two sessions created it at once); rename the duplicate: recipe_edit {recipe:"${parentId}", expectedRevision:${duplicate.revision}, ops:[{op:"meta", slug:"<a free slug>"}]}`) : fail("RECIPE_PARENT_MISSING", `Recipe ${chain[chain.length - 1].slug} extends ${parentId}, which is not in the store; point extends at an existing recipe (recipe_edit meta extends)`));
    chain.push(parent);
    if (chain.length - 1 > RECIPE_LIMITS.extendsDepth) return fail("RECIPE_EXTENDS_DEPTH", `Recipe ${leaf.slug} extends more than ${RECIPE_LIMITS.extendsDepth} levels (${chain.map((recipe) => recipe.slug).join(" → ")})`);
    parentId = parentOf(parent);
  }
  return chain;
}
function resolutionChain(store, leaf, admitDuplicates = false) {
  const chain = extendsChain(store, leaf, (recipe) => recipe.extends, admitDuplicates).reverse();
  const common3 = commonRecipe(store);
  return common3 && !chain.some((recipe) => recipe.id === common3.id) ? [common3, ...chain] : chain;
}
function recipeBrief(store, recipe) {
  let chain;
  try {
    chain = resolutionChain(store, recipe);
  } catch {
    chain = [recipe];
  }
  if (!chain.some((link) => link.items.some((item2) => overrideKey(item2) === BRIEF_ID))) return DEFAULT_RECIPE_BRIEF;
  const item = effectiveEntries(chain).get(BRIEF_ID)?.item;
  if (!item || !isActive(item) || item.type !== "default") return DEFAULT_RECIPE_BRIEF;
  const format = RECIPE_FORMATS.find((f) => f === item.params?.videoFormat) ?? "auto";
  const preparation = RECIPE_PREPARATIONS.find((p) => p === item.params?.sourcePreparation) ?? "auto";
  return { format, preparation };
}
function effectiveEntries(chain) {
  const items =  new Map();
  chain.forEach((link, depth) => {
    for (const item of link.items) {
      const key = overrideKey(item);
      if (item.status === "superseded" && !items.has(key) && link.items.some((other) => other.id !== item.id && overrideKey(other) === key)) continue;
      items.set(key, { item: { ...item, from: link.slug }, depth });
    }
  });
  return items;
}
function effectiveRecipe(store, handle) {
  const recipe = typeof handle === "string" ? recipeEntry(store, handle).recipe : handle;
  const chain = resolutionChain(store, recipe);
  const stages = [];
  for (const link of [...chain].reverse()) for (const stage2 of [...link.stages].sort((a, b) => a.order - b.order)) if (!stages.some((known2) => known2.id === stage2.id)) stages.push(stage2);
  const stageIndex = new Map(stages.map((stage2, index) => [stage2.id, index]));
  const items = effectiveEntries(chain);
  const byPosition = (a, b) => (stageIndex.get(a.item.stage) ?? stages.length) - (stageIndex.get(b.item.stage) ?? stages.length) || a.depth - b.depth || a.item.order - b.item.order || (a.item.id < b.item.id ? -1 : 1);
  const ordered = [...items.values()].sort(byPosition).map((entry) => entry.item);
  const leafDepth = chain.length - 1;
  const leaf = chain[leafDepth];
  const holders = new Map([...items.entries()].filter(([, entry]) => entry.depth === leafDepth).map(([key, entry]) => [entry.item.id, key]));
  const shadowed = leaf.items.filter((item) => !holders.has(item.id)).map((item) => ({
    depth: leafDepth,
    item: compact({ ...item, from: leaf.slug, shadowedBy: items.get(overrideKey(item))?.depth === leafDepth ? items.get(overrideKey(item)).item.id : void 0 })
  }));
  const allItems = shadowed.length ? [...items.values(), ...shadowed].sort(byPosition).map((entry) => entry.item) : ordered;
  const active = ordered.filter(isActive);
  const itemHashes = {};
  for (const [key, { item }] of items) if (isActive(item)) itemHashes[key] = recipeSha256(recipeCanonicalJson(recipeOperationalItem(item)));
  return {
    recipe,
    chain: chain.map((link) => compact({ id: link.id, slug: link.slug, revision: link.revision, shopCard: recordedShopCard(link), shopSource: link.shopSource })),
    stages,
    items: ordered,
    active,
    allItems,
    itemHashes,
    effectiveHash: recipeEffectiveHash(itemHashes)
  };
}
function recordedShopCard(recipe) {
  return recipe.shopOrigin?.copyId === recipe.id ? recipe.shopOrigin.cardId : void 0;
}
function recipesListResult(store, params) {
  const within = (folderId) => {
    if (params.folderId === void 0) return true;
    for (let id2 = folderId, steps2 = 0; id2 !== null && steps2 <= RECIPE_LIMITS.folders; steps2++) {
      if (id2 === params.folderId) return true;
      id2 = store.folders.folders.find((folder) => folder.id === id2)?.parentId ?? null;
    }
    return false;
  };
  const recipes = store.recipes.map((entry) => entry.recipe).filter((recipe) => (params.includeArchived || !recipe.archived) && within(recipe.folderId) && (params.tag === void 0 || recipe.tags.includes(params.tag))).sort((a, b) => Number(b.slug === RECIPE_COMMON_SLUG) - Number(a.slug === RECIPE_COMMON_SLUG) || (folderPath(store, a.folderId) ?? "").localeCompare(folderPath(store, b.folderId) ?? "") || a.title.localeCompare(b.title)).map((recipe) => compact({
    id: recipe.id,
    slug: recipe.slug,
    title: recipe.title,
    shopCard: recordedShopCard(recipe),
    description: recipe.description,
    brief: recipeBrief(store, recipe),
    folderId: recipe.folderId,
    folderPath: folderPath(store, recipe.folderId),
    extends: slugOf(store, recipe.extends),
    tags: recipe.tags,
    legacySlugs: recipe.legacySlugs.length ? recipe.legacySlugs : void 0,
    revision: recipe.revision,
    archived: recipe.archived || void 0,
    counts: {
      active: recipe.items.filter(isActive).length,
      draft: recipe.items.filter((item) => item.status === "draft").length,
      needsReview: recipe.items.filter((item) => item.needsReview && isActive(item)).length
    },
    updatedAt: recipe.updatedAt
  }));
  return compact({
    folders: [...store.folders.folders].sort((a, b) => a.order - b.order).map((folder) => ({ ...folder, path: folderPath(store, folder.id) })),
    foldersRevision: store.folders.revision,
    confirmPolicy: recipeConfirmPolicy(store),
    recipes,
    unreadable: store.unreadable.length ? store.unreadable : void 0
  });
}
function parseRecipeHistory(lines) {
  const entries = [];
  for (const line of lines) {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(value) || !Number.isSafeInteger(value.revision) || !Array.isArray(value.ops)) continue;
    let author;
    try {
      author = parseAuthor(value.author, "author", broken);
    } catch {
      author = { kind: "system" };
    }
    entries.push(compact({
      revision: value.revision,
      at: typeof value.at === "string" ? value.at : "",
      author,
      operationId: typeof value.operationId === "string" ? value.operationId : void 0,
      quote: typeof value.quote === "string" ? value.quote : void 0,
      revertOf: Number.isSafeInteger(value.revertOf) ? value.revertOf : void 0,
      repair: value.repair === true ? true : void 0,
      ops: value.ops.filter(isRecord).map((op) => compact({ op: String(op.op), itemId: typeof op.itemId === "string" ? op.itemId : void 0, before: op.before, after: op.after }))
    }));
  }
  return entries.sort((a, b) => a.revision - b.revision);
}
function recipeForLegacyName(store, name) {
  const candidates = store.recipes.map((entry) => entry.recipe);
  return candidates.find((recipe) => recipe.slug === name) ?? candidates.find((recipe) => recipe.legacySlugs.includes(name)) ?? null;
}
function knownStages(store, recipe) {
  const ids = new Set(recipe.stages.map((stage2) => stage2.id));
  try {
    for (const link of resolutionChain(store, recipe, true)) for (const stage2 of link.stages) ids.add(stage2.id);
  } catch {
  }
  return ids;
}
function inheritedItems(store, recipe) {
  const map =  new Map();
  try {
    const chain = resolutionChain(store, recipe, true).slice(0, -1);
    for (const link of chain) for (const item of link.items) map.set(overrideKey(item), { ...item, from: link.slug });
  } catch {
  }
  return map;
}
function withRecipe(store, next) {
  const known2 = store.recipes.some((entry) => entry.recipe.id === next.id);
  return {
    ...store,
    recipes: known2 ? store.recipes.map((entry) => entry.recipe.id === next.id ? { ...entry, recipe: next } : entry) : [...store.recipes, { recipe: next, fileRevision: "pending" }],
    duplicates: store.duplicates?.filter((entry) => entry.recipe.id !== next.id)
  };
}
function linkIndex(recipe) {
  let index = linkIndexes.get(recipe);
  if (index) return index;
  const counts =  new Map();
  for (const item of recipe.items) {
    const key = overrideKey(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  index =  new Map();
  for (const item of recipe.items) {
    const key = overrideKey(item);
    const entries = index.get(key) ?? [];
    entries.push({ item, skippable: item.status === "superseded" && counts.get(key) > 1 });
    index.set(key, entries);
  }
  linkIndexes.set(recipe, index);
  return index;
}
function winnerOf(chain, key) {
  let winner;
  for (const link of chain) for (const entry of linkIndex(link).get(key) ?? []) {
    if (entry.skippable && !winner) continue;
    winner = { item: entry.item, link };
  }
  return winner;
}
function confirmedContent(item) {
  let content = confirmedContents.get(item);
  if (content === void 0) {
    content = recipeCanonicalJson([recipeOperationalItem(item), item.confirmedVia ?? null, item.confirmation ?? null]);
    confirmedContents.set(item, content);
  }
  return content;
}
function confirmedInForce(store, recipe, keys, admitDuplicates = false) {
  let chain;
  try {
    chain = resolutionChain(store, recipe, admitDuplicates);
  } catch {
    return null;
  }
  const rules =  new Map();
  for (const key of keys ?? new Set(chain.flatMap((link) => [...linkIndex(link).keys()]))) {
    const winner = winnerOf(chain, key);
    if (winner?.item.status === "confirmed") rules.set(key, { itemId: winner.item.id, from: winner.link.slug, origin: winner.link.id, content: confirmedContent(winner.item) });
  }
  return rules;
}
function changedOwnKeys(previous, next) {
  const before = linkIndex(previous);
  const after = linkIndex(next);
  const changed =  new Set();
  for (const key of  new Set([...before.keys(), ...after.keys()])) {
    const was = before.get(key) ?? [];
    const is = after.get(key) ?? [];
    if (was.length !== is.length || was.some((entry, index) => entry.item !== is[index].item || entry.skippable !== is[index].skippable)) changed.add(key);
  }
  return changed;
}
function changedChainKeys(before, previous, after, written) {
  let was;
  let is;
  try {
    was = resolutionChain(before, previous, true);
    is = resolutionChain(after, written);
  } catch {
    return null;
  }
  const changed =  new Set();
  for (const key of new Set([...was, ...is].flatMap((link) => [...linkIndex(link).keys()]))) {
    const a = winnerOf(was, key);
    const b = winnerOf(is, key);
    if (a?.item !== b?.item || a?.link.id !== b?.link.id) changed.add(key);
  }
  return changed;
}
function assertConfirmedInForceKept(before, after, written, previous, context, quoteFor) {
  if (!isAgent(context.author)) return;
  const policy = recipeConfirmPolicy(after);
  const settled = { ...written, items: previous?.items ?? [] };
  const baseline = withRecipe(after, settled);
  const beforeOf = (id2) => byId(before, id2) ?? before.duplicates?.find((entry) => entry.recipe.id === id2)?.recipe;
  const check = (recipe, keys) => {
    const own2 = recipe.id === written.id;
    let old = own2 && !previous ? null : confirmedInForce(before, own2 ? previous : beforeOf(recipe.id) ?? recipe, keys, true);
    if (old === null) old = confirmedInForce(baseline, own2 ? settled : recipe, keys);
    if (old === null) return;
    const now = confirmedInForce(after, recipe, keys) ??  new Map();
    for (const key of  new Set([...old.keys(), ...now.keys()])) {
      const was = old.get(key);
      const is = now.get(key);
      if (was && is && was.content === is.content && was.origin === is.origin) continue;
      const rule = was ?? is;
      const what = !is ? "take the user's confirmed rule" : !was ? "bring the user's confirmed rule" : "change the user's confirmed rule";
      const how = !is ? " out of force" : !was ? " back into force" : "";
      const where = `${rule.itemId}${rule.itemId === key ? "" : ` (key ${key})`} of ${rule.from}${rule.origin === recipe.id ? "" : `, in force in ${recipe.slug}`}`;
      if (policy === "ui-only") fail("RECIPE_CONFIRM_UI_ONLY", `This write would ${what} ${where}${how}; under confirmPolicy ui-only only the user does that, in Sclyp «Рецепты»`);
      const quote = quoteFor(key);
      if (!quote || !quote.trim()) fail("RECIPE_CONFIRMED_NEEDS_QUOTE", `This write would ${what} ${where}${how}; do it only with the user's verbatim words (quote)`);
    }
  };
  check(written, null);
  const legacyName = (name) => Boolean(context.legacyNames?.has(name)) || (previous?.legacySlugs ?? []).includes(name) || written.legacySlugs.includes(name);
  const targetOf = (store, name) => recipeForLegacyName(store, name) ?? (legacyName(name) ? "legacy file" : null);
  for (const name of new Set([previous?.slug, written.slug, ...previous?.legacySlugs ?? [], ...written.legacySlugs].filter((name2) => name2 !== void 0))) {
    const was = targetOf(before, name);
    const is = targetOf(after, name);
    const id2 = (target) => target === null ? null : target === "legacy file" ? target : target.id;
    if (id2(was) === id2(is)) continue;
    const confirmed = was !== null && was !== "legacy file" && (confirmedInForce(before, was, null, true)?.size ?? 0) > 0;
    if (was !== "legacy file" && !confirmed) continue;
    const label2 = (target) => target === null ? "nothing" : target === "legacy file" ? "the legacy file" : `recipe ${target.slug}`;
    const what = `This write would make read_recipe {name:"${name}"} serve ${label2(is)} instead of ${label2(was)}${confirmed ? ", which holds the user's confirmed rules" : ""}`;
    if (policy === "ui-only") fail("RECIPE_CONFIRM_UI_ONLY", `${what}; under confirmPolicy ui-only only the user does that, in Sclyp «Рецепты»`);
    const quote = quoteFor(`read_recipe:${name}`);
    if (!quote || !quote.trim()) fail("RECIPE_CONFIRMED_NEEDS_QUOTE", `${what}; do it only with the user's verbatim words (quote)`);
  }
  const narrow = previous ? previous.extends === written.extends ? changedOwnKeys(previous, written) : changedChainKeys(before, previous, after, written) : null;
  if (narrow && !narrow.size) return;
  for (const entry of after.recipes) {
    const recipe = entry.recipe;
    if (recipe.id === written.id) continue;
    if (!chainHolds(after, recipe, written.id) && !chainHolds(before, beforeOf(recipe.id) ?? recipe, written.id, true)) continue;
    check(recipe, narrow);
  }
}
function recipeSlugFromTitle(store, title, reserved =  new Set()) {
  const base = Array.from(title.toLowerCase()).map((symbol) => TRANSLIT[symbol] ?? symbol).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56).replace(/-+$/g, "");
  const root = RECIPE_SLUG_PATTERN.test(base) && base !== RECIPE_COMMON_SLUG ? base : `recipe-${base || "new"}`.slice(0, 56).replace(/-+$/g, "");
  const taken = (slug) => reserved.has(slug) || store.recipes.some((entry) => entry.recipe.slug === slug || entry.recipe.legacySlugs.includes(slug));
  if (!taken(root)) return root;
  for (let index = 2; ; index++) if (!taken(`${root}-${index}`)) return `${root}-${index}`;
}
function parseRecipeBundle(input) {
  let value = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input.charCodeAt(0) === 65279 ? input.slice(1) : input);
    } catch {
      return unusable("The file is not JSON");
    }
  }
  const bundle = exactKeys(value, "bundle", ["format", "version", "recipes"], ["exportedAt", "folders"], unusable);
  if (bundle.format !== RECIPE_BUNDLE_FORMAT) unusable(`bundle.format must be ${RECIPE_BUNDLE_FORMAT} (a Sclyp recipes export)`);
  if (bundle.version !== 1) unusable("bundle.version must be 1 (a newer Sclyp wrote it?)");
  const folders = list(bundle.folders ?? [], "bundle.folders", RECIPE_LIMITS.folders, (folder, at) => {
    const entry = exactKeys(folder, at, ["id", "name", "parentId", "order"], [], unusable);
    return {
      id: matching(entry.id, `${at}.id`, RECIPE_FOLDER_ID_PATTERN, unusable),
      name: text(entry.name, `${at}.name`, RECIPE_LIMITS.folderName, { fault: unusable }),
      parentId: entry.parentId === null ? null : matching(entry.parentId, `${at}.parentId`, RECIPE_FOLDER_ID_PATTERN, unusable),
      order: finite(entry.order, `${at}.order`, unusable)
    };
  }, unusable);
  unique(folders.map((folder) => folder.id), "bundle.folders", unusable);
  for (const folder of folders) {
    if (folder.parentId !== null && !folders.some((other) => other.id === folder.parentId)) unusable(`bundle folder ${folder.id} names a parent the bundle does not hold`);
    const seen =  new Set();
    for (let at = folder.id; at !== null; at = folders.find((other) => other.id === at)?.parentId ?? null) {
      if (seen.has(at)) unusable("bundle folders form a cycle");
      seen.add(at);
    }
  }
  const recipes = list(bundle.recipes, "bundle.recipes", RECIPE_LIMITS.recipes, (raw, at) => {
    const entry = exactKeys(raw, at, ["recipe", "extendsSlug"], ["history"], unusable);
    let recipe;
    try {
      recipe = parseRecipeValue(entry.recipe);
    } catch (error) {
      if (error instanceof RecipeError) return unusable(`${at}: ${error.message}`);
      throw error;
    }
    return compact({
      recipe,
      extendsSlug: entry.extendsSlug === null ? null : matching(entry.extendsSlug, `${at}.extendsSlug`, RECIPE_SLUG_PATTERN, unusable),
      history: entry.history === void 0 ? void 0 : parseRecipeHistory(list(entry.history, `${at}.history`, 1e5, (line) => JSON.stringify(line), unusable))
    });
  }, unusable);
  if (!recipes.length) unusable("The bundle holds no recipes");
  unique(recipes.map((entry) => entry.recipe.id), "bundle.recipes (ids)", unusable);
  unique(recipes.map((entry) => entry.recipe.slug), "bundle.recipes (slugs)", unusable);
  return { format: RECIPE_BUNDLE_FORMAT, version: 1, exportedAt: bundle.exportedAt === void 0 ? "" : isoTime(bundle.exportedAt, "bundle.exportedAt", unusable), folders, recipes };
}
function parseRecipeImportParams(input) {
  const params = exactKeys(input, "params", ["bundle"], ["folderId", "keepStatuses", "quote"]);
  return compact({
    bundle: parseRecipeBundle(params.bundle),
    folderId: params.folderId === void 0 || params.folderId === null ? params.folderId : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
    keepStatuses: params.keepStatuses === void 0 ? void 0 : flag(params.keepStatuses, "keepStatuses"),
    quote: params.quote === void 0 ? void 0 : quoteField(params.quote, "quote")
  });
}
function planRecipeImport(store, request, context, newId) {
  if (isAgent(context.author) && request.keepStatuses) fail("RECIPE_USER_ONLY", "keepStatuses keeps confirmations; only the user imports that way, in Sclyp «Рецепты»");
  const bundle = request.bundle;
  const notes = [];
  const note = (kind, slug, ref, words) => {
    notes.push({ kind, slug, ref, text: words });
  };
  const target = request.folderId ?? null;
  if (target !== null && !store.folders.folders.some((folder) => folder.id === target)) fail("NOT_FOUND", `No folder ${target} (recipes_list)`);
  if (store.recipes.length + store.unreadable.length + bundle.recipes.length > RECIPE_LIMITS.recipes)
    fail("RECIPE_LIMIT", `The store holds at most ${RECIPE_LIMITS.recipes} recipes; this import would make ${store.recipes.length + store.unreadable.length + bundle.recipes.length}`);
  const folders = store.folders.folders.map((folder) => ({ ...folder }));
  const folderIds =  new Map();
  if (folders.length + bundle.folders.length > RECIPE_LIMITS.folders) fail("RECIPE_LIMIT", `The store holds at most ${RECIPE_LIMITS.folders} folders`);
  const depth = (id2) => {
    let count = 0;
    for (let at = id2; at !== null && count <= RECIPE_LIMITS.folders; count++) at = folders.find((folder) => folder.id === at)?.parentId ?? null;
    return count;
  };
  const waiting = [...bundle.folders];
  while (waiting.length) {
    const index = Math.max(0, waiting.findIndex((folder2) => folder2.parentId === null || folderIds.has(folder2.parentId)));
    const [folder] = waiting.splice(index, 1);
    const parentId = folder.parentId === null ? target : folderIds.get(folder.parentId) ?? target;
    if (depth(parentId) + 1 > RECIPE_LIMITS.folderDepth) fail("RECIPE_LIMIT", `Folders nest at most ${RECIPE_LIMITS.folderDepth} deep; import into a folder higher up`);
    const id2 = matching(newId("folder"), "folderId", RECIPE_FOLDER_ID_PATTERN);
    if (folders.some((other) => other.id === id2)) fail("RECIPE_EXISTS", `Folder ${id2} exists`);
    const order = folder.parentId === null ? Math.max(-1, ...folders.filter((other) => other.parentId === parentId).map((other) => other.order)) + 1 : folder.order;
    folders.push({ id: id2, name: folder.name, parentId, order });
    folderIds.set(folder.id, id2);
  }
  const answered = (name) => store.recipes.some((entry) => entry.recipe.slug === name || entry.recipe.legacySlugs.includes(name)) || Boolean(store.duplicates?.some((entry) => entry.recipe.slug === name));
  const planned =  new Set();
  const slugs =  new Map();
  const ids =  new Map();
  const taken = (slug) => slug === RECIPE_COMMON_SLUG || planned.has(slug) || Boolean(context.legacyNames?.has(slug)) || answered(slug);
  for (const { recipe } of bundle.recipes) {
    let slug = recipe.slug;
    if (taken(slug)) {
      const root = slug.slice(0, 56).replace(/-+$/g, "");
      for (let index = 2; ; index++) if (!taken(`${root}-${index}`)) {
        slug = `${root}-${index}`;
        break;
      }
    }
    planned.add(slug);
    slugs.set(recipe.slug, slug);
    if (recipe.slug === RECIPE_COMMON_SLUG) note("common-renamed", slug, recipe.slug, `«${recipe.title}» (common of the exporting store) came in as the ordinary recipe ${slug}; this store's common rules stay in force`);
    else if (slug !== recipe.slug) note("slug-renamed", slug, recipe.slug, `${recipe.slug} is taken here; it came in as ${slug}`);
    const id2 = matching(newId("recipe"), "id", RECIPE_ID_PATTERN);
    if (byId(store, id2) || [...ids.values()].includes(id2)) fail("RECIPE_EXISTS", `Recipe ${id2} exists`);
    ids.set(recipe.id, id2);
  }
  const mapSlug = (slug) => slug === RECIPE_COMMON_SLUG ? slug : slugs.get(slug) ?? slug;
  const mapRef = (ref) => {
    const at = ref.indexOf("#");
    return at < 0 ? ref : `${mapSlug(ref.slice(0, at))}${ref.slice(at)}`;
  };
  const extendsOf = (entry, slug) => {
    const parent = entry.extendsSlug;
    if (parent === null) return null;
    const inBundle = parent === RECIPE_COMMON_SLUG ? void 0 : bundle.recipes.find((other) => other.recipe.slug === parent);
    if (inBundle) return ids.get(inBundle.recipe.id);
    const found = store.recipes.find((other) => other.recipe.slug === parent)?.recipe;
    if (found) {
      if (parent !== RECIPE_COMMON_SLUG) note("extends-store", slug, parent, `${slug} now extends ${parent} of this store (the bundle does not hold its parent)`);
      return found.id;
    }
    note("extends-dropped", slug, parent, `${slug} extended ${parent}, which neither the bundle nor this store holds; it extends nothing now`);
    return null;
  };
  const keep = request.keepStatuses === true;
  const importedSource = (item) => compact({
    kind: isAgent(context.author) ? "agent" : "user",
    date: context.today,
    author: context.author.kind === "system" ? { kind: "user" } : context.author,
    legacy: item.source.legacy
  });
  const importedReason = (item) => {
    const quotes = [...new Set([item.source.quote, item.confirmation?.quote].filter((quote) => Boolean(quote?.trim())))];
    if (!quotes.length) return item.reason;
    const head = item.reason ? `${item.reason}
` : "";
    let note2 = quotes.map((quote) => `${RECIPE_IMPORT_QUOTE_LABEL} «${quote}»`).join("\n");
    const room = RECIPE_LIMITS.reason - chars(head);
    if (room < chars(RECIPE_IMPORT_QUOTE_LABEL) + 4) return item.reason;
    if (chars(note2) > room) note2 = `${Array.from(note2).slice(0, room - 2).join("")}…»`;
    return `${head}${note2}`;
  };
  const itemOf = (item) => {
    const moved = compact({ ...item, rev: 1, overrides: item.overrides === void 0 ? void 0 : mapRef(item.overrides), supersedes: item.supersedes.map(mapRef), updatedAt: context.now });
    if (keep) return isActive(item) ? moved : compact({ ...moved, needsReview: void 0 });
    const unvouched = compact({ ...moved, source: importedSource(item), reason: importedReason(item), confirmedVia: void 0, confirmation: void 0 });
    return isActive(item) ? compact({ ...unvouched, status: "draft", needsReview: true }) : compact({ ...unvouched, needsReview: void 0 });
  };
  const legacyClaimed =  new Set();
  let created = bundle.recipes.map((entry) => {
    const source = entry.recipe;
    const slug = slugs.get(source.slug);
    const kept = keep ? source.legacySlugs.filter((name) => !answered(name) && !planned.has(name) && !legacyClaimed.has(name)) : [];
    for (const name of kept) legacyClaimed.add(name);
    const dropped = source.legacySlugs.filter((name) => !kept.includes(name));
    if (dropped.length) note("legacy-dropped", slug, dropped.join(", "), `${slug} no longer answers read_recipe for ${dropped.join(", ")} (${keep ? "another recipe here does" : "an import keeps read_recipe names only with the user's «Сохранить статусы»"})`);
    if (kept.length) note("legacy-kept", slug, kept.join(", "), `${slug} answers read_recipe for ${kept.join(", ")}`);
    const auto = (source.autoLegacySlugs ?? []).filter((name) => kept.includes(name));
    const agentNames = (source.agentLegacySlugs ?? []).filter((name) => kept.includes(name));
    if (entry.history?.length) note("history-in-file", slug, String(entry.history.length), `The bundle's history of ${source.slug} (${entry.history.length} entries) stays in the file; ${slug} starts its own history at r1`);
    return {
      ...source,
      id: ids.get(source.id),
      slug,
      folderId: source.folderId !== null && folderIds.has(source.folderId) ? folderIds.get(source.folderId) : target,
      extends: extendsOf(entry, slug),
      legacySlugs: kept,
      autoLegacySlugs: auto.length ? auto : void 0,
      agentLegacySlugs: agentNames.length ? agentNames : void 0,
      items: source.items.map(itemOf),
      revision: 1,
      createdAt: context.now,
      updatedAt: context.now
    };
  }).map((recipe) => compact(recipe));
  const createdIds = new Set(created.map((recipe) => recipe.id));
  const ordered = [];
  const rest = [...created];
  while (rest.length) {
    const index = Math.max(0, rest.findIndex((recipe) => recipe.extends === null || !createdIds.has(recipe.extends) || ordered.some((done) => done.id === recipe.extends)));
    ordered.push(...rest.splice(index, 1));
  }
  let pending = { ...store, folders: { ...store.folders, folders }, recipes: [...store.recipes, ...created.map((recipe) => ({ recipe, fileRevision: "absent" }))] };
  const stageTitle = (id2) => bundle.recipes.flatMap((entry) => entry.recipe.stages).find((stage2) => stage2.id === id2)?.title ?? RECIPE_DEFAULT_STAGES.find((stage2) => stage2.id === id2)?.title ?? id2;
  for (const draft of ordered) {
    let recipe = pending.recipes.find((entry) => entry.recipe.id === draft.id).recipe;
    try {
      extendsChain(pending, recipe);
    } catch (error) {
      if (error instanceof RecipeError) fail(error.code, `${recipe.slug}: ${error.message}`);
      throw error;
    }
    const inherited = inheritedItems(pending, recipe);
    const items = recipe.items.map((item) => {
      if (item.overrides === void 0) return item;
      const [slug, key] = item.overrides.split("#");
      const parent = inherited.get(key);
      if (parent && parent.from === slug) return item;
      note("override-dropped", recipe.slug, item.id, `${recipe.slug}: item ${item.id} overrode ${item.overrides}, which ${recipe.slug} does not inherit here; it is an own item now`);
      return compact({ ...item, overrides: void 0 });
    });
    const known2 = knownStages(pending, recipe);
    const missing = [...new Set(items.map((item) => item.stage).filter((stage2) => !known2.has(stage2)))];
    const stages = [...recipe.stages, ...missing.map((id2, index) => ({ id: id2, title: stageTitle(id2), order: Math.max(-1, ...recipe.stages.map((stage2) => stage2.order)) + 1 + index }))];
    if (missing.length) note("stage-added", recipe.slug, missing.join(", "), `${recipe.slug} got the stages ${missing.join(", ")} its items use (its parent here lacks them)`);
    if (stages.length > RECIPE_LIMITS.stages) fail("RECIPE_LIMIT", `${recipe.slug} would have more than ${RECIPE_LIMITS.stages} stages`);
    recipe = { ...recipe, items, stages };
    assertRecipeWritable(recipe, `${recipe.slug} would exceed 1 MiB`);
    pending = withRecipe(pending, recipe);
  }
  created = created.map((recipe) => pending.recipes.find((entry) => entry.recipe.id === recipe.id).recipe);
  for (const recipe of created) {
    const bare = { ...recipe, items: [] };
    const was = confirmedInForce(withRecipe(pending, bare), bare, null) ??  new Map();
    const is = confirmedInForce(pending, recipe, null) ??  new Map();
    for (const [key, rule] of was) {
      const now = is.get(key);
      if (createdIds.has(rule.origin) || now && now.content === rule.content && now.origin === rule.origin) continue;
      note("replaces-confirmed", recipe.slug, `${rule.from}#${rule.itemId}`, `${recipe.slug} replaces the user's confirmed rule ${rule.itemId} of ${rule.from} with its own item ${key}`);
    }
    assertConfirmedInForceKept(store, pending, recipe, null, context, () => request.quote);
  }
  const results = created.map((recipe) => {
    const source = bundle.recipes.find((entry) => ids.get(entry.recipe.id) === recipe.id).recipe;
    const { items: _items, ...meta } = recipe;
    void _items;
    return { recipe, fromSlug: source.slug, history: historyEntry(1, context, request.quote, [
      { op: "recipe-import", after: compact({ ...meta, from: compact({ slug: source.slug, revision: source.revision, exportedAt: bundle.exportedAt || void 0 }), keepStatuses: keep || void 0 }) },
      ...recipe.items.map((item) => ({ op: "create", itemId: item.id, before: null, after: item }))
    ]) };
  });
  const active = created.flatMap((recipe) => recipe.items.filter(isActive));
  return {
    folders: bundle.folders.length ? compact({ version: 1, revision: store.folders.revision + 1, confirmPolicy: store.folders.confirmPolicy, folders }) : null,
    created: results,
    notes,
    counts: {
      recipes: created.length,
      items: active.length,
      toReview: active.filter((item) => item.needsReview).length,
      confirmed: active.filter((item) => item.status === "confirmed").length
    }
  };
}
var RECIPE_ITEM_TYPES, RECIPE_STATUSES, RECIPE_ACTIVE_STATUSES, RECIPE_EVIDENCE_KINDS, RECIPE_LINK_KINDS, RECIPE_CONFIRM_POLICIES, RECIPE_COMMON_SLUG, RECIPE_LEGACY_TOPICS, RECIPE_DEFAULT_STAGES, RECIPE_LIMITS, RECIPE_ID_PATTERN, RECIPE_FOLDER_ID_PATTERN, RECIPE_SLUG_PATTERN, RECIPE_LEGACY_SLUG_PATTERN, RECIPE_ITEM_ID_PATTERN, RECIPE_STAGE_ID_PATTERN, RECIPE_TOOL_NAME_PATTERN, TAG_PATTERN, PARAM_KEY_PATTERN, DATE_PATTERN, HASH_PATTERN, RECIPE_FORMATS, RECIPE_PREPARATIONS, DEFAULT_RECIPE_BRIEF, RecipeError, fail, bad, broken, isRecord, own, chars, CONTROL, CONTROL_LINE, withUnknown, integer, finite, matching, oneOf, flag, unique, isoTime, KEPT, recipeUnknownKeys, ITEM_REF_PATTERN, ITEM_KEYS, ITEM_OPTIONAL, parseTags, parseLegacySlugs, RECIPE_KEYS, serializeRecipe, serializeRecipeFolders, EMPTY_FOLDERS, recipeConfirmPolicy, recipeIndexes, byId, commonRecipe, isActive, overrideKey, BRIEF_ID, recipeOperationalItem, recipeEffectiveHash, folderPath, slugOf, PROSE_OVERRIDE, quoteField, isAgent, linkIndexes, confirmedContents, chainHolds, utf8Length, historyEntry, serializeRecipeHistoryEntry, TRANSLIT, RECIPE_BUNDLE_FORMAT, unusable, RECIPE_IMPORT_QUOTE_LABEL;
var init_core = __esm({
  "src/features/nle/recipes/core.ts"() {
    "use strict";
    RECIPE_ITEM_TYPES = ["step", "check", "propose", "gate", "default", "ban", "asset"];
    RECIPE_STATUSES = ["confirmed", "draft", "superseded", "retired"];
    RECIPE_ACTIVE_STATUSES = ["confirmed", "draft"];
    RECIPE_EVIDENCE_KINDS = ["frame", "file", "revision", "tool", "quote", "note"];
    RECIPE_LINK_KINDS = ["mcp-tool", "motion-template", "caption-preset", "sound", "scene-layout", "voice-preset", "recipe", "memory", "external"];
    RECIPE_CONFIRM_POLICIES = ["quote", "ui-only"];
    RECIPE_COMMON_SLUG = "common";
    RECIPE_LEGACY_TOPICS = [
      "obs-banner",
      "reels-anime-guide",
      "reels-anime-stream-guide",
      "reels-anime-turbo",
      "reels-anime-vtuber",
      "reels-delta-vtuber",
      "reels-en-cartoon-dub",
      "reels-process-meditative",
      "reels-screenwriter",
      "reels-social-posts-en",
      "reels-talking-head",
      "youtube-talking-head",
      "youtube-tutorial-oksi"
    ];
    RECIPE_DEFAULT_STAGES = [
      { id: "prepare", title: "Подготовка", order: 0 },
      { id: "proposal", title: "Анализ и предложение", order: 1 },
      { id: "edit", title: "Монтаж", order: 2 },
      { id: "voice", title: "Звук и голос", order: 3 },
      { id: "graphics", title: "Графика и вставки", order: 4 },
      { id: "captions", title: "Субтитры", order: 5 },
      { id: "review", title: "Проверка", order: 6 },
      { id: "export", title: "Экспорт и публикация", order: 7 }
    ];
    RECIPE_LIMITS = Object.freeze({
      recipeBytes: 1048576,
      items: 1e3,
      recipes: 500,
      folders: 200,
      folderDepth: 4,
      extendsDepth: 3,
      ops: 50,
      title: 120,
      description: 2e3,
      text: 2e3,
      reason: 1e3,
      section: 60,
      quote: 1e3,
      checkText: 500,
      params: 24,
      paramValue: 200,
      links: 16,
      linkRef: 200,
      linkNote: 300,
      tags: 12,
      stages: 24,
      stageTitle: 60,
      folderName: 60,
      legacySlugs: 16,
      video: 40,
      label: 80,
      client: 80,
      session: 120,
      readLimit: 200,
      searchLimit: 50,
      historyLimit: 50,
      legacyFile: 120
    });
    RECIPE_ID_PATTERN = /^r-[a-z0-9]{1,40}$/;
    RECIPE_FOLDER_ID_PATTERN = /^f-[a-z0-9]{1,40}$/;
    RECIPE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
    RECIPE_LEGACY_SLUG_PATTERN = /^[a-z0-9][a-z0-9.-]{0,79}$/;
    RECIPE_ITEM_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;
    RECIPE_STAGE_ID_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
    RECIPE_TOOL_NAME_PATTERN = /^[a-z][a-z0-9_]{1,63}$/;
    TAG_PATTERN = /^[\p{Ll}\p{N}][\p{Ll}\p{N}-]{0,31}$/u;
    PARAM_KEY_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/;
    DATE_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
    HASH_PATTERN = /^[0-9a-f]{64}$/;
    RECIPE_FORMATS = ["auto", "talking-head", "longform", "tutorial", "process", "atmosphere", "highlights"];
    RECIPE_PREPARATIONS = ["auto", "clean", "full"];
    DEFAULT_RECIPE_BRIEF = { format: "auto", preparation: "auto" };
    RecipeError = class extends Error {
      constructor(code, message, cause) {
        super(message);
        this.cause = cause;
        this.code = code;
        this.name = "RecipeError";
      }
      code;
    };
    fail = (code, message) => {
      throw new RecipeError(code, message);
    };
    bad = (message) => fail("INVALID_REQUEST", message);
    broken = (message) => fail("RECIPE_INVALID", message);
    isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
    own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
    chars = (text3) => Array.from(text3).length;
    CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u;
    CONTROL_LINE = /[\u0000-\u001f\u007f-\u009f]/u;
    withUnknown = (parsed, raw, required, optional = []) => keepUnknown(parsed, raw, [...required, ...optional]);
    integer = (value, path, min, max, fault = bad) => Number.isSafeInteger(value) && value >= min && value <= max ? value : fault(`${path} must be an integer in ${min}…${max}`);
    finite = (value, path, fault = bad) => typeof value === "number" && Number.isFinite(value) ? value : fault(`${path} must be a finite number`);
    matching = (value, path, pattern, fault = bad) => typeof value === "string" && pattern.test(value) ? value : fault(`${path} must match ${pattern.source}`);
    oneOf = (value, path, values, fault = bad) => values.includes(value) ? value : fault(`${path} must be one of ${values.join(", ")}`);
    flag = (value, path, fault = bad) => typeof value === "boolean" ? value : fault(`${path} must be a boolean`);
    unique = (values, path, fault = bad) => {
      const seen =  new Set();
      for (const value of values) {
        if (seen.has(value)) fault(`${path} has a duplicate: ${value}`);
        seen.add(value);
      }
    };
    isoTime = (value, path, fault = bad) => typeof value === "string" && value.length <= 40 && !Number.isNaN(Date.parse(value)) ? value : fault(`${path} must be an ISO date-time`);
    KEPT = Symbol("sclyp.recipe.kept");
    recipeUnknownKeys = (value) => [...(keptOf(value)?.keys ?? []).map(([, key]) => key), ...keptOf(value)?.links?.length ? ["links"] : []];
    ITEM_REF_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}#[a-z0-9][a-z0-9._-]{0,63}$/;
    ITEM_KEYS = ["id", "rev", "type", "stage", "order", "text", "links", "source", "status", "supersedes", "createdAt", "updatedAt"];
    ITEM_OPTIONAL = ["section", "reason", "params", "check", "confirmedVia", "confirmation", "supersededBy", "overrides", "retiredReason", "needsReview"];
    parseTags = (value, path, fault = bad) => {
      const tags = list(value, path, RECIPE_LIMITS.tags, (tag, at) => matching(tag, at, TAG_PATTERN, fault), fault);
      unique(tags, path, fault);
      return tags;
    };
    parseLegacySlugs = (value, path, fault = bad) => {
      const slugs = list(value, path, RECIPE_LIMITS.legacySlugs, (slug, at) => matching(slug, at, RECIPE_LEGACY_SLUG_PATTERN, fault), fault);
      unique(slugs, path, fault);
      return slugs;
    };
    RECIPE_KEYS = ["schema", "id", "slug", "title", "description", "folderId", "extends", "tags", "legacySlugs", "stages", "items", "revision", "createdAt", "updatedAt", "archived"];
    serializeRecipe = (recipe) => `${JSON.stringify(orderedRecipe(recipe), null, 2)}
`;
    serializeRecipeFolders = (folders) => `${JSON.stringify(restoreUnknown(compact({
      version: 1,
      revision: folders.revision,
      confirmPolicy: folders.confirmPolicy,
      folders: folders.folders.map((folder) => restoreUnknown({ id: folder.id, name: folder.name, parentId: folder.parentId, order: folder.order }, keptOf(folder)))
    }), keptOf(folders)), null, 2)}
`;
    EMPTY_FOLDERS = { version: 1, revision: 0, folders: [] };
    recipeConfirmPolicy = (store) => store.folders.confirmPolicy ?? "quote";
    recipeIndexes =  new WeakMap();
    byId = (store, id2) => recipeIndex(store).get(id2);
    commonRecipe = (store) => store.recipes.find((entry) => entry.recipe.slug === RECIPE_COMMON_SLUG)?.recipe;
    isActive = (item) => RECIPE_ACTIVE_STATUSES.includes(item.status);
    overrideKey = (item) => item.overrides ? item.overrides.slice(item.overrides.indexOf("#") + 1) : item.id;
    BRIEF_ID = "sclyp.studio.source";
    recipeOperationalItem = (item) => compact({
      id: item.id,
      type: item.type,
      stage: item.stage,
      text: item.text,
      reason: item.reason,
      params: item.params,
      check: item.check,
      links: item.links
    });
    recipeEffectiveHash = (itemHashes) => recipeSha256(recipeCanonicalJson(Object.keys(itemHashes).sort().map((key) => [key, itemHashes[key]])));
    folderPath = (store, folderId) => {
      const names = [];
      const seen =  new Set();
      for (let id2 = folderId; id2 !== null && !seen.has(id2); ) {
        seen.add(id2);
        const folder = store.folders.folders.find((candidate) => candidate.id === id2);
        if (!folder) return names.length ? names.reverse().join(" / ") : null;
        names.push(folder.name);
        id2 = folder.parentId;
      }
      return names.length ? names.reverse().join(" / ") : null;
    };
    slugOf = (store, id2) => id2 === null ? null : byId(store, id2)?.slug ?? id2;
    PROSE_OVERRIDE = [
      /не\s+действу/iu,
      /не\s+применя/iu,
      /переопредел/iu,
      /отменя(?:ет|ется|ют)(?=$|[^\p{L}\p{N}])/iu,
      /вместо\s+(?:правила|пункта|общего|родительск|основного)/iu,
      /\boverrid(?:e|es|ing)\s+(?:the|rule|item)/iu,
      /\binstead\s+of\s+(?:the\s+)?(?:rule|item|parent|common)/iu,
      /\bdoes(?:\s+not|n['’]t)\s+apply\b/iu,
      new RegExp("(?:^|[^\\p{L}\\p{N}])(?:замен|отмен|перекрыва|replac|supersed|overrid)\\p{L}*\\s+(?:(?:правило|пункт|the\\s+rule|rule|item)\\s+)?[a-z0-9][a-z0-9-]{1,63}#[a-z0-9][a-z0-9._-]{0,63}", "iu")
    ];
    quoteField = (value, path) => text(value, path, RECIPE_LIMITS.quote, { multiline: true });
    isAgent = (author) => author.kind !== "user";
    linkIndexes =  new WeakMap();
    confirmedContents =  new WeakMap();
    chainHolds = (store, recipe, id2, admitDuplicates = false) => {
      try {
        return resolutionChain(store, recipe, admitDuplicates).some((link) => link.id === id2);
      } catch {
        return false;
      }
    };
    utf8Length = (value) => {
      let length = 0;
      for (const symbol of value) {
        const code = symbol.codePointAt(0);
        length += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
      }
      return length;
    };
    historyEntry = (revision, context, quote, ops, extra = {}) => compact({ revision, at: context.now, author: context.author, operationId: context.operationId, quote, ...extra, ops });
    serializeRecipeHistoryEntry = (entry) => JSON.stringify(fileValue(entry));
    TRANSLIT = {
      а: "a",
      б: "b",
      в: "v",
      г: "g",
      д: "d",
      е: "e",
      ё: "e",
      ж: "zh",
      з: "z",
      и: "i",
      й: "y",
      к: "k",
      л: "l",
      м: "m",
      н: "n",
      о: "o",
      п: "p",
      р: "r",
      с: "s",
      т: "t",
      у: "u",
      ф: "f",
      х: "h",
      ц: "ts",
      ч: "ch",
      ш: "sh",
      щ: "sch",
      ъ: "",
      ы: "y",
      ь: "",
      э: "e",
      ю: "yu",
      я: "ya",
      і: "i",
      ї: "yi",
      є: "ye",
      ґ: "g"
    };
    RECIPE_BUNDLE_FORMAT = "sclyp-recipes";
    unusable = (message) => fail("RECIPE_BUNDLE_INVALID", message);
    RECIPE_IMPORT_QUOTE_LABEL = "Цитата из файла (не подтверждена):";
  }
});

function hasTechniqueExampleReference(text3) {
  const seconds = /(?:^|[^\p{L}\p{N}_])(?:на|в|at)\s+\d+[.,]\d+\s*(?:сек(?:унд(?:а|е|ы|у)?)?|[сs])(?![\p{L}\p{N}_])/iu;
  const offsets = /(?:^|[^\p{L}\p{N}_])(?:(?:в|at|таймкод|t\s*=)\s*\d+|на\s+\d{4,})(?:[.,]\d+)?\s*(?:мс|ms|мкс|us)(?![\p{L}\p{N}_])/iu;
  const clock = /\b(?!9:16\b(?![.:]\d))\d{1,2}:\d{2}(?:[.:]\d+)?\b/u;
  const file = /(?:^|[\s"'(=«])(?:[a-z]:[\\/]|file:\/\/|\\\\|(?:~|\.{1,2}|output)[\\/]|\/[^\s/]+\/)|\.(?:mp4|mov|mkv|webm|m4v)\b/iu;
  const example = /\b(?:S\d+\s*[·/]\s*V\d+|mediaId|(?:result|reference|source|time|start|end)(?:Ms|Us)|adapted\s+ms\s+\d+)\b/iu;
  return seconds.test(text3) || offsets.test(text3) || clock.test(text3) || file.test(text3) || example.test(text3);
}
var init_technique_text = __esm({
  "src/features/nle/recipes/technique-text.ts"() {
    "use strict";
  }
});

function record(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((k) => !keys.includes(k)))
    return invalid("Expected only " + keys.join(", "));
  return value;
}
function choice(v, list4) {
  return list4.find((x) => x === v) ?? invalid("Expected one of " + list4.join(", "));
}
function label(v, max) {
  return typeof v === "string" && v.trim().length > 0 && v.length <= max && !/[\r\n]/u.test(v) ? v.trim() : invalid("Supply a short, non-empty label");
}
function singleLine(text3, field2, max) {
  if (typeof text3 !== "string" || !text3.trim() || Array.from(text3).length > max || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(text3))
    return invalid(field2 + " needs a single line of 1–" + max + " characters");
  return text3.trim();
}
function parseDirection(value) {
  const p = record(value, directionFields);
  const direction = {};
  for (const key of directionFields) {
    direction[key] = singleLine(p[key], "technique.direction." + key, RECIPE_LIMITS.paramValue);
    checkPortableRule(direction[key]);
  }
  return direction;
}
function parseTechnique(value, options = {}) {
  const p = record(value, fields2);
  if (options.requireDirection && p.direction === void 0)
    return invalid("Describe technique.direction for this alternative: " + directionFields.join(", "));
  if (!Array.isArray(p.layers) || !p.layers.length || new Set(p.layers).size !== p.layers.length)
    return invalid("Specify distinct editable layers");
  const stack = p.layers.map((layer2) => choice(layer2, layers));
  if (stack.includes("camera") !== (p.zoom !== void 0) || p.zoom !== void 0 && (!Array.isArray(p.zoom) || p.zoom.length !== 3 || p.zoom.some((z) => typeof z !== "number" || !(z >= 1 && z <= 8))))
    return invalid("For a camera layer specify zoom as [start, accent, end] scale factors, 1–8");
  if (p.accent !== void 0 && (typeof p.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(p.accent))) return invalid("accent needs #rrggbb");
  return {
    group: label(p.group, 30),
    variant: label(p.variant, 26),
    anchor: choice(p.anchor, anchors),
    layers: stack,
    animation: choice(p.animation, animations),
    zone: choice(p.zone, zones),
    enter: fraction(p.enter),
    exit: fraction(p.exit),
    ...p.zoom !== void 0 ? { zoom: p.zoom } : {},
    ...p.accent !== void 0 ? { accent: p.accent } : {},
    ...p.direction !== void 0 ? { direction: parseDirection(p.direction) } : {}
  };
}
function techniqueCue(technique2, itemId, content, startUs, accentUs, endUs) {
  const span = endUs - startUs;
  const enterEndUs = Math.min(accentUs, startUs + Math.round(technique2.enter * span));
  const exitStartUs = Math.max(accentUs, endUs - Math.round(technique2.exit * span));
  return {
    group: technique2.group,
    variant: technique2.variant,
    itemId,
    content,
    startUs,
    accentUs,
    endUs,
    enterEndUs,
    exitStartUs,
    layers: technique2.layers,
    animation: technique2.animation,
    zone: technique2.zone,
    accent: technique2.accent,
    ...technique2.zoom ? { zoomPoints: technique2.zoom.map((scale, i) => ({ timeUs: [startUs, accentUs, endUs][i], scale, ease: "smooth" })) } : {}
  };
}
function decode(params) {
  const values =  Object.create(null);
  const direction =  Object.create(null);
  const prefix2 = "tech.direction.";
  for (const [key, value] of Object.entries(params)) {
    if (key === "tech.direction") return invalid("Supply each tech.direction field separately");
    if (key.startsWith(prefix2)) direction[key.slice(prefix2.length)] = value;
    else if (key.startsWith("tech.")) values[key.slice(5)] = value;
  }
  return parseTechnique({
    ...values,
    layers: String(values.layers).split(","),
    ...Object.keys(direction).length ? { direction } : {},
    ...values.zoom !== void 0 ? { zoom: String(values.zoom).split(",").map(Number) } : {}
  });
}
function checkPortableRule(text3) {
  if (hasTechniqueExampleReference(text3))
    invalid("Use content, a relative duration and editable layers in the rule. Keep file names and example times in applied/evidence.");
}
function storyboard(occurrences, groups) {
  const counts =  new Map();
  const rows = occurrences.map(({ option: option2, content, startUs: startUs2, accentUs, endUs: endUs2, notes }, planIndex) => {
    counts.set(option2, (counts.get(option2) ?? 0) + 1);
    const { group, variant, anchor, layers: layers2 } = option2.technique;
    return {
      planIndex,
      itemId: option2.itemId,
      group,
      variant,
      anchor,
      content,
      startUs: startUs2,
      accentUs,
      endUs: endUs2,
      ..."proposalId" in option2 ? { proposalId: option2.proposalId, status: option2.status } : {},
      soundLayers: layers2.filter((layer2) => layer2 === "sound" || layer2 === "music"),
      ...notes,
      missing: noteFields.filter((key) => !notes[key])
    };
  }).sort((a, b) => a.startUs - b.startUs || a.accentUs - b.accentUs);
  const warnings = [];
  let coveredUs = 0, endUs = 0;
  for (const [i, row] of rows.entries()) {
    const prev = rows[i - 1];
    if (prev?.itemId === row.itemId)
      warnings.push({ code: "adjacent-repeat", planIndex: row.planIndex, previousPlanIndex: prev.planIndex });
    if (row.startUs < endUs) {
      const withPlanIndices = rows.slice(0, i).filter((r) => r.endUs > row.startUs).map((r) => r.planIndex);
      warnings.push({ code: "overlap", planIndex: row.planIndex, withPlanIndices });
    }
    coveredUs += Math.max(0, row.endUs - Math.max(endUs, row.startUs));
    endUs = Math.max(endUs, row.endUs);
  }
  const startUs = rows[0]?.startUs ?? null, spanUs = endUs - (startUs ?? 0);
  const summary = {
    count: rows.length,
    startUs,
    endUs: rows.length ? endUs : null,
    spanUs,
    coveredUs,
    coverage: spanUs ? coveredUs / spanUs : null,
    perMinute: spanUs ? rows.length * 6e7 / spanUs : null,
    soundCount: rows.filter((row) => row.soundLayers.length).length,
    soundDecisions: rows.filter((row) => !!row.sound).length
  };
  const usage = [...groups].map(([group, alternatives]) => {
    const options = alternatives.map((o) => ({
      itemId: o.itemId,
      variant: o.technique.variant,
      anchor: o.technique.anchor,
      status: o.status,
      count: counts.get(o) ?? 0
    }));
    return { group, count: options.reduce((sum, o) => sum + o.count, 0), options };
  });
  return { summary, rows, usage, warnings };
}
function planRecipeTechniques(effective, input) {
  if (!Array.isArray(input) || input.length > 200) return invalid("Provide at most 200 occurrences");
  const groups =  new Map();
  const issues = [];
  const directionNeeded = [];
  for (const item of effective.active) {
    if (!Object.keys(item.params ?? {}).some((k) => k.startsWith("tech."))) {
      if (/^studio-[0-9a-f]{16}-s\d+-v\d+$/.test(item.id))
        issues.push({ itemId: item.id, reason: "Example only. Distil a conditional step with editable layers before using it." });
      continue;
    }
    try {
      if (item.type !== "step" || !item.check) return invalid("A technique must be a step with a check");
      checkPortableRule(item.text + " " + item.check.text);
      const technique2 = decode(item.params);
      checkPortableRule(technique2.group + " " + technique2.variant);
      const options = groups.get(technique2.group) ?? [];
      if (options.some((o) => o.technique.variant === technique2.variant)) invalid("Duplicate variant name in " + technique2.group);
      if (!technique2.direction) directionNeeded.push(item.id);
      options.push({ itemId: item.id, from: item.from, status: item.status, rule: item.text, verify: item.check.text, technique: technique2 });
      groups.set(technique2.group, options);
    } catch (error) {
      if (!(error instanceof RecipeError)) throw error;
      issues.push({ itemId: item.id, reason: error.message });
    }
  }
  const choose = (cue) => {
    if (cue.proposalId !== void 0) {
      const item = effective.active.find((i) => i.id === cue.proposalId && i.type === "propose" && /^sclyp\.direction\.selection(?:\.|$)/.test(i.id));
      if (!item?.check || cue.group !== void 0 || cue.variant !== void 0)
        return invalid("Use a selection proposalId alone, or a technique group and variant");
      return {
        itemId: item.id,
        proposalId: item.id,
        status: item.status,
        from: item.from,
        rule: item.text,
        verify: item.check.text,
        technique: { group: "sclyp.direction.selection", variant: item.section ?? item.id, anchor: choice(cue.anchor, anchors), layers: [] }
      };
    }
    const group = label(cue.group, 30);
    const option2 = groups.get(group)?.find((o) => o.technique.variant === cue.variant);
    if (!option2 || cue.anchor !== option2.technique.anchor) return invalid("Select an active variant and its content anchor in " + group);
    return option2;
  };
  const seen =  new Set();
  const occurrences = input.map((value) => {
    const cue = record(value, ["group", "variant", "proposalId", "anchor", "startUs", "accentUs", "endUs", "content", ...noteFields]);
    const option2 = choose(cue);
    const { group } = option2.technique;
    const time2 = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : invalid("Use integer microseconds");
    const startUs = time2(cue.startUs), accentUs = time2(cue.accentUs), endUs = time2(cue.endUs);
    if (startUs >= accentUs || accentUs >= endUs) return invalid("Expected startUs < accentUs < endUs");
    const key = JSON.stringify([group, accentUs]);
    if (seen.has(key)) return invalid("Choose one variant per occurrence");
    seen.add(key);
    const notes = {};
    for (const key2 of noteFields) if (cue[key2] !== void 0) notes[key2] = singleLine(cue[key2], key2, 300);
    return { option: option2, content: label(cue.content, 500), startUs, accentUs, endUs, notes };
  });
  const plan = occurrences.map(({ option: option2, content, startUs, accentUs, endUs }) => {
    if ("proposalId" in option2) return {
      itemId: option2.itemId,
      proposalId: option2.proposalId,
      status: option2.status,
      content,
      startUs,
      accentUs,
      endUs,
      anchor: option2.technique.anchor,
      rule: option2.rule,
      verify: option2.verify
    };
    return {
      ...techniqueCue(option2.technique, option2.itemId, content, startUs, accentUs, endUs),
      rule: option2.rule,
      ...option2.technique.direction ? { direction: option2.technique.direction } : {},
      verify: option2.verify
    };
  });
  return {
    recipeId: effective.recipe.id,
    effectiveHash: effective.effectiveHash,
    issues,
    groups: [...groups].map(([group, options]) => ({ group, options })),
    plan,
    storyboard: storyboard(occurrences, groups),
    ...directionNeeded.length ? { directionNeeded } : {},
    guidance: "Read global rules with recipe_read. Match this material to the rule and intent. Check avoid against nearby choices, skip inapplicable groups. Preserve keep and the order enter → accent → exit. Vary only what adapt allows. Review storyboard in time order. planIndex is zero-based. Explain missing choices (why this option, adapt for this shot, sound or intentional silence). Check repeats and overlaps against alternatives in groups. Density covers first start to last end. soundLayers describe declared layers only. " + (directionNeeded.length ? "Items in directionNeeded are older steps without direction. Review the rule and any accepted example before interpreting the layout or timing. " : "") + "Build independent layers on original video and audio. Split zoomPoints at actual cuts. Never place Studio renders as footage. Verify with recipe_audit and a reversible edit."
  };
}
var anchors, layers, animations, zones, invalid, fraction, directionFields, fields2, noteFields;
var init_techniques = __esm({
  "src/features/nle/recipes/techniques.ts"() {
    "use strict";
    init_core();
    init_technique_text();
    anchors = ["word", "phrase", "pause", "gesture", "action", "beat", "cut", "shot"];
    layers = ["camera", "titles", "graphics", "matte", "transition", "sound", "music", "speed", "cut"];
    animations = ["letters", "words", "pop", "slide", "draw", "fade", "hold", "wipe"];
    zones = ["above", "below", "left", "right", "center", "subject", "full"];
    invalid = (why) => {
      throw new RecipeError("INVALID_REQUEST", why);
    };
    fraction = (v) => typeof v === "number" && v >= 0 && v <= 0.5 ? v : invalid("Enter and exit are fractions of this occurrence, between 0 and 0.5");
    directionFields = ["intent", "avoid", "keep", "adapt", "enter", "accent", "exit"];
    fields2 = ["group", "variant", "anchor", "layers", "animation", "zone", "enter", "exit", "zoom", "accent", "direction"];
    noteFields = ["why", "adapt", "sound"];
  }
});

var library_host_exports = {};
__export(library_host_exports, {
  nleRecipeLibraryHost: () => nleRecipeLibraryHost
});
var nleRecipeLibraryHost;
var init_library_host = __esm({
  "src/features/nle/recipes/library-host.ts"() {
    "use strict";
    nleRecipeLibraryHost = () => null;
  }
});

var BUNDLED_FONT_DATA;
var init_bundled_fonts_generated = __esm({
  "src/features/nle/bundled-fonts.generated.ts"() {
    "use strict";
    BUNDLED_FONT_DATA = [
      { "family": "Manrope", "category": "sans", "weights": [400, 500, 600, 700, 800], "faces": { "400": "Manrope-Regular.ttf", "500": "Manrope-Medium.ttf", "600": "Manrope-SemiBold.ttf", "700": "Manrope-Bold.ttf", "800": "Manrope-ExtraBold.ttf" }, "documentFaces": false },
      { "family": "Geologica", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Geologica-Regular.ttf", "600": "Geologica-SemiBold.ttf", "700": "Geologica-Bold.ttf", "800": "Geologica-ExtraBold.ttf", "900": "Geologica-Black.ttf" } },
      { "family": "Golos Text", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "GolosText-Regular.ttf", "600": "GolosText-SemiBold.ttf", "700": "GolosText-Bold.ttf", "800": "GolosText-ExtraBold.ttf", "900": "GolosText-Black.ttf" } },
      { "family": "Inter Tight", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "InterTight-Regular.ttf", "600": "InterTight-SemiBold.ttf", "700": "InterTight-Bold.ttf", "800": "InterTight-ExtraBold.ttf", "900": "InterTight-Black.ttf" } },
      { "family": "Montserrat", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Montserrat-Regular.ttf", "600": "Montserrat-SemiBold.ttf", "700": "Montserrat-Bold.ttf", "800": "Montserrat-ExtraBold.ttf", "900": "Montserrat-Black.ttf" } },
      { "family": "Nunito", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Nunito-Regular.ttf", "600": "Nunito-SemiBold.ttf", "700": "Nunito-Bold.ttf", "800": "Nunito-ExtraBold.ttf", "900": "Nunito-Black.ttf" } },
      { "family": "Onest", "category": "sans", "weights": [400, 500, 600, 700, 800, 900], "faces": { "400": "Onest-Regular.ttf", "500": "Onest-Medium.ttf", "600": "Onest-SemiBold.ttf", "700": "Onest-Bold.ttf", "800": "Onest-ExtraBold.ttf", "900": "Onest-Black.ttf" } },
      { "family": "Rubik", "category": "sans", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Rubik-Regular.ttf", "600": "Rubik-SemiBold.ttf", "700": "Rubik-Bold.ttf", "800": "Rubik-ExtraBold.ttf", "900": "Rubik-Black.ttf" } },
      { "family": "Comfortaa", "category": "display", "weights": [400], "faces": { "400": "Comfortaa-Variable.ttf" }, "variableWeight": "300 700" },
      { "family": "Dela Gothic One", "category": "display", "weights": [400], "faces": { "400": "DelaGothicOne-Regular.ttf" } },
      { "family": "Oswald", "category": "display", "weights": [400, 500, 600, 700], "faces": { "400": "Oswald-Regular.ttf", "500": "Oswald-Medium.ttf", "600": "Oswald-SemiBold.ttf", "700": "Oswald-Bold.ttf" } },
      { "family": "Rubik Mono One", "category": "display", "weights": [400], "faces": { "400": "RubikMonoOne-Regular.ttf" } },
      { "family": "Russo One", "category": "display", "weights": [400], "faces": { "400": "RussoOne-Regular.ttf" } },
      { "family": "Tektur", "category": "display", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Tektur-Regular.ttf", "600": "Tektur-SemiBold.ttf", "700": "Tektur-Bold.ttf", "800": "Tektur-ExtraBold.ttf", "900": "Tektur-Black.ttf" } },
      { "family": "Unbounded", "category": "display", "weights": [400, 600, 700, 800, 900], "faces": { "400": "Unbounded-Regular.ttf", "600": "Unbounded-SemiBold.ttf", "700": "Unbounded-Bold.ttf", "800": "Unbounded-ExtraBold.ttf", "900": "Unbounded-Black.ttf" } },
      { "family": "Cormorant", "category": "serif", "weights": [400, 500, 600, 700], "faces": { "400": "Cormorant-Regular.ttf", "500": "Cormorant-Medium.ttf", "600": "Cormorant-SemiBold.ttf", "700": "Cormorant-Bold.ttf" } },
      { "family": "Playfair Display", "category": "serif", "weights": [400], "faces": { "400": "PlayfairDisplay-Variable.ttf" }, "variableWeight": "400 900" },
      { "family": "Yeseva One", "category": "serif", "weights": [400], "faces": { "400": "YesevaOne-Regular.ttf" } },
      { "family": "Caveat", "category": "script", "weights": [400, 500, 600, 700], "faces": { "400": "Caveat-Regular.ttf", "500": "Caveat-Medium.ttf", "600": "Caveat-SemiBold.ttf", "700": "Caveat-Bold.ttf" } },
      { "family": "Pacifico", "category": "script", "weights": [400], "faces": { "400": "Pacifico-Regular.ttf" } }
    ];
  }
});

var FALLBACK, BUNDLED_FONTS, byFamily;
var init_bundled_fonts = __esm({
  "src/features/nle/bundled-fonts.ts"() {
    "use strict";
    init_bundled_fonts_generated();
    FALLBACK = {
      sans: '"Segoe UI", sans-serif',
      display: '"Segoe UI", sans-serif',
      serif: "Georgia, serif",
      script: "cursive"
    };
    BUNDLED_FONTS = Object.freeze(BUNDLED_FONT_DATA.map((font2) => Object.freeze({
      id: font2.family.toLowerCase().replace(/\s+/g, "-"),
      family: font2.family,
      label: font2.family,
      css: `"${font2.family}", ${FALLBACK[font2.category]}`,
      category: font2.category,
      weights: font2.weights
    })));
    byFamily = new Map(BUNDLED_FONTS.map((font2) => [font2.family.toLowerCase(), font2]));
  }
});

var init_studio_brief = __esm({
  "src/features/nle/recipes/studio-brief.ts"() {
    "use strict";
  }
});

var init_studio_grade = __esm({
  "src/features/nle/recipes/studio-grade.ts"() {
    "use strict";
    init_core();
    init_studio_compositor_plan();
  }
});

var init_studio_checks = __esm({
  "src/features/nle/recipes/studio-checks.ts"() {
    "use strict";
  }
});

var init_studio_proof = __esm({
  "src/features/nle/recipes/studio-proof.ts"() {
    "use strict";
    init_core();
  }
});

var studioError;
var init_studio = __esm({
  "src/features/nle/recipes/studio.ts"() {
    "use strict";
    init_core();
    init_studio_brief();
    init_studio_compositor_plan();
    init_studio_grade();
    init_studio_checks();
    init_studio_proof();
    init_techniques();
    studioError = (detail, code = "RECIPE_STUDIO_INVALID") => {
      throw new RecipeError(code, detail);
    };
  }
});

function record2(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return invalid2(path, "must be a JSON object");
  return value;
}
function shape(fields4, required) {
  return (raw, path) => {
    const input = record2(raw, path);
    const result = {};
    for (const key of required) if (!Object.hasOwn(input, key)) invalid2(path, "requires " + String(key));
    for (const [key, value] of Object.entries(input)) {
      if (!Object.hasOwn(fields4, key)) invalid2(path, "has unknown field " + key);
      result[key] = fields4[key](value, path + "." + key);
    }
    return result;
  };
}
function studioFont(name = "Inter Tight") {
  const family = name.toLowerCase();
  return BUNDLED_FONTS.find((f) => f.id === family || f.family.toLowerCase() === family) ?? invalid2("font", "requires a bundled font family or id");
}
function layer(kind, fields4, ...required) {
  const full = { ...common, ...fields4, kind: choice2(kind) };
  return shape(full, ["kind", "startUs", "endUs", ...required]);
}
function splitUnits(line, unit = "line") {
  if (unit === "line") return [line];
  if (unit === "word") return line.split(/(\s+)/u).filter(Boolean);
  return graphemes ? Array.from(graphemes.segment(line), (item) => item.segment) : Array.from(line);
}
function checkTimes(keys, start, end, path) {
  let last = start - 1;
  for (const key of keys ?? []) {
    if (key.atUs <= last || key.atUs > end) invalid2(path, "needs increasing times inside [" + start + ", " + end + "]");
    last = key.atUs;
  }
}
function parseStudioComposition(value, durationUs) {
  if (!Number.isSafeInteger(durationUs) || durationUs <= 0) invalid2("durationUs", "must be a positive integer");
  const plan = composition(value, "plan");
  if (plan.grade && !plan.grade.red && !plan.grade.green && !plan.grade.blue && !plan.grade.vignette)
    invalid2("grade", "needs at least one curve or a vignette");
  if (!plan.camera && !plan.grade && plan.layers.length === 0) invalid2("plan", "needs a camera, grade or layers");
  checkTimes(plan.camera, 0, durationUs, "camera");
  checkTimes(plan.stage, 0, durationUs, "stage");
  let units = 0, cells = 0;
  for (const [i, l] of plan.layers.entries()) {
    const p = "layers[" + i + "]";
    const span = l.endUs - l.startUs;
    if (span <= 0 || l.endUs > durationUs) invalid2(p, "requires 0 ≤ startUs < endUs ≤ durationUs");
    checkTimes(l.keyframes, l.startUs, l.endUs, p);
    let delay = 0;
    if (l.kind === "text") {
      if (l.personOnly && l.behindPerson) invalid2(p, "cannot be both on and behind the person");
      const n = l.text.split("\n").flatMap((s) => splitUnits(s, l.unit)).filter((s) => s.trim()).length;
      delay = (n - 1) * (l.staggerUs ?? 0);
      units += n;
    }
    if (delay + (l.enterUs ?? 0) + (l.exitUs ?? 0) > span || delay >= span) invalid2(p, "entrance, stagger and exit exceed layer");
    if (l.kind === "grid") {
      cells += l.rows * l.columns;
      if (l.active > l.rows * l.columns) invalid2(p, "has more active cells than grid cells");
    }
    if (l.kind !== "rect" && l.kind !== "text" && l.kind !== "ellipse" && l.kind !== "badge" && l.keyframes?.some((key) => key.fill !== void 0)) invalid2(p, "fill animation needs text, badge, rect or ellipse");
    if (l.kind === "silhouette" && l.behindPerson) invalid2(p, "cannot hide the silhouette behind itself");
  }
  if (units > 1536 || cells > 4096) invalid2("plan", "exceeds 1536 text units or 4096 grid cells");
  return plan;
}
var invalid2, list3, number2, choice2, flag2, color, mediaId, font, text2, time, axis, size2, fraction2, radius, blur, pixelSize, ease, pose2, stage, keyframe, camera, common, box, ink2, lettering, outline, tile2, kinds, readLayer, STUDIO_CURVE_INPUTS, curve, grade, composition, Graphemes, graphemes;
var init_studio_compositor_plan = __esm({
  "src/features/nle/recipes/studio-compositor-plan.ts"() {
    "use strict";
    init_bundled_fonts();
    init_studio();
    invalid2 = (path, issue) => studioError("Composition " + path + " " + issue);
    list3 = (read, min, max) => (v, p) => {
      if (!Array.isArray(v) || v.length < min || v.length > max) return invalid2(p, "requires " + min + "–" + max + " items");
      return Array.from(v, (item, index) => read(item, p + "[" + index + "]"));
    };
    number2 = (min, max, integer2 = false) => (v, p) => typeof v === "number" && v >= min && v <= max && (!integer2 || Number.isSafeInteger(v)) ? v : invalid2(p, "requires " + (integer2 ? "an integer" : "a number") + " in [" + min + ", " + max + "]");
    choice2 = (...options) => (v, p) => options.find((o) => v === o) ?? invalid2(p, "requires one of " + options.join(", "));
    flag2 = (v, p) => typeof v === "boolean" ? v : invalid2(p, "must be boolean");
    color = (v, p) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : invalid2(p, "requires #RRGGBB");
    mediaId = (v, p) => typeof v === "string" && /^m\d{1,16}-\d{1,2}$/.test(v) ? v : invalid2(p, "requires an attached studio image id");
    font = (v, p) => typeof v === "string" && v.length <= 64 ? studioFont(v).family : invalid2(p, "requires a bundled font");
    text2 = (v, p) => typeof v === "string" && v.length <= 512 && Array.from(v).length <= 256 && v.trim() && !/[\u0000-\u0009\u000b-\u001f\u007f]/u.test(v) && v.split("\n").length <= 12 ? v : invalid2(p, "requires 1–256 printable characters on up to 12 lines");
    time = number2(0, Number.MAX_SAFE_INTEGER, true);
    axis = number2(-2, 3);
    size2 = number2(1e-3, 4);
    fraction2 = number2(0, 1);
    radius = number2(0, 0.5);
    blur = number2(0, 0.08);
    pixelSize = number2(5e-3, 0.25);
    ease = choice2("linear", "smooth", "in", "out", "back", "hold");
    pose2 = { x: axis, y: axis, scale: number2(1e-3, 8), angle: number2(-1080, 1080), opacity: fraction2 };
    stage = shape({ atUs: time, ...pose2, ease }, ["atUs"]);
    keyframe = shape({ atUs: time, ...pose2, ease, progress: fraction2, fill: fraction2, blur }, ["atUs"]);
    camera = shape(
      { atUs: time, x: fraction2, y: fraction2, scale: number2(1, 8), angle: pose2.angle, headroom: number2(0, 0.4), ease },
      ["atUs", "x", "y", "scale", "angle"]
    );
    common = {
      startUs: time,
      endUs: time,
      ...pose2,
      space: choice2("screen", "source"),
      behindPerson: flag2,
      enterUs: time,
      exitUs: time,
      blur,
      keyframes: list3(keyframe, 1, 128)
    };
    box = { width: size2, height: size2 };
    ink2 = { color, glow: blur, shadow: blur };
    lettering = { ...ink2, text: text2, font, weight: number2(100, 900, true), align: choice2("left", "center", "right") };
    outline = { outline: number2(0, 0.1), outlineColor: color, fill: fraction2 };
    tile2 = { ...box, ...ink2, ...outline };
    kinds = {
      text: layer("text", {
        ...box,
        ...lettering,
        ...outline,
        personOnly: flag2,
        staggerUs: time,
        arc: number2(-1, 1),
        tracking: number2(-0.3, 1),
        unit: choice2("letter", "word", "line"),
        motion: choice2("up", "down", "left", "right", "arc", "zoom", "stretch", "flip", "none"),
        distance: number2(0, 8),
        motionBlur: fraction2
      }, "text", "width"),
      badge: layer("badge", { ...box, ...lettering, background: color, radius, pixelSize }, "text", "width", "height"),
      image: layer("image", { ...box, mediaId, fit: choice2("cover", "contain"), radius }, "mediaId", "width", "height"),
      rect: layer("rect", { ...tile2, radius, gradient: color }, "width", "height"),
      ellipse: layer("ellipse", tile2, "width", "height"),
      line: layer("line", {
        ...ink2,
        points: list3(shape({ x: axis, y: axis }, ["x", "y"]), 2, 128),
        strokeWidth: number2(1e-4, 0.2),
        radius
      }, "points"),
      grid: layer("grid", {
        ...box,
        ...ink2,
        rows: number2(1, 32, true),
        columns: number2(1, 32, true),
        active: number2(0, 1024, true),
        inactiveColor: color,
        gap: number2(0, 0.9),
        radius,
        play: flag2
      }, "width", "height", "rows", "columns", "active"),
      silhouette: layer("silhouette", { color, edgeColor: color, pixelSize }),
      flash: layer("flash", { ...box, color })
    };
    readLayer = (v, p) => {
      const { kind } = record2(v, p);
      if (typeof kind !== "string" || !Object.hasOwn(kinds, kind)) return invalid2(p, "has unknown layer kind");
      return kinds[kind](v, p);
    };
    STUDIO_CURVE_INPUTS = [0, 10, 24, 55, 95, 140, 179, 224, 255];
    curve = list3(number2(0, 255, true), STUDIO_CURVE_INPUTS.length, STUDIO_CURVE_INPUTS.length);
    grade = shape({ red: curve, green: curve, blue: curve, vignette: fraction2, centerX: fraction2, centerY: fraction2 }, []);
    composition = shape({
      grade,
      camera: list3(camera, 1, 128),
      stage: list3(stage, 1, 128),
      layers: list3(readLayer, 0, 96)
    }, ["layers"]);
    Graphemes = Intl.Segmenter;
    graphemes = Graphemes && new Graphemes();
  }
});

var studio_layout_exports = {};
__export(studio_layout_exports, {
  createStudioLayout: () => createStudioLayout,
  instantiateStudioLayout: () => instantiateStudioLayout,
  readStudioLayout: () => readStudioLayout,
  studioLayoutParams: () => studioLayoutParams,
  studioLayoutSlots: () => studioLayoutSlots
});
function percentBindings(layers2) {
  const bindings =  new Map();
  const figures = [];
  for (const [i, layer2] of layers2.entries()) {
    if (layer2.kind !== "text" && layer2.kind !== "badge") continue;
    const digits = /^(100|[1-9]?\d)(%)?$/.exec(layer2.text);
    if (!digits || bindings.has(titleKey(layer2))) continue;
    const next = layers2[i + 1];
    const sign = !digits[2] && next?.kind === "text" && next.text === "%" && next.startUs < layer2.endUs && next.endUs > layer2.startUs ? next : null;
    if (!digits[2] && !sign) continue;
    const slot = figures.length ? "percent" + (figures.length + 1) : "percent";
    figures.push({ slot, value: Number(digits[1]), start: layer2.startUs, end: layer2.endUs });
    bindings.set(titleKey(layer2), { slot, ...digits[2] ? { sign: "inline" } : {} });
    if (sign) bindings.set(titleKey(sign), { slot, sign: "only" });
  }
  for (const [i, layer2] of layers2.entries()) if (layer2.kind === "grid") {
    const match = figures.filter((f) => f.start <= layer2.startUs && f.end > layer2.startUs && Math.round(f.value * layer2.rows * layer2.columns / 100) === layer2.active);
    if (match.length === 1) bindings.set(i, { slot: match[0].slot });
  }
  return bindings;
}
function createStudioLayout(plan, durationUs) {
  if (!plan || plan.baseMediaId !== void 0) return null;
  const { camera: camera2, stage: stage2, layers: layers2 } = parseStudioComposition(plan.composition, durationUs);
  if (!camera2 && !layers2.length) return null;
  const percent = percentBindings(layers2);
  const counter = { text: 0, badge: 0, image: 0, count: 0 };
  const names =  new Map();
  function name(kind, source) {
    const id2 = kind + ":" + source;
    if (!names.has(id2)) names.set(id2, kind + ++counter[kind]);
    return names.get(id2);
  }
  const portable2 = layers2.map((layer2, i) => {
    if (layer2.kind === "image") {
      const { mediaId: mediaId2, ...rest } = layer2;
      return { ...rest, slot: name("image", mediaId2) };
    }
    if (layer2.kind === "grid") {
      const { active: _active, ...rest } = layer2;
      return { ...rest, slot: percent.get(i)?.slot ?? name("count", String(i)) };
    }
    if (layer2.kind === "text" || layer2.kind === "badge") {
      const { text: text3, ...rest } = layer2;
      const binding = percent.get(titleKey(layer2)) ?? { slot: name(layer2.kind, titleKey(layer2)) };
      return { ...rest, ...binding, ...layer2.kind === "text" && layer2.staggerUs ? { steps: steps(text3, layer2.unit) } : {} };
    }
    return layer2;
  });
  return { version: 1, durationUs, needsMask: mask(portable2), ...camera2 && { camera: camera2 }, ...stage2 && { stage: stage2 }, layers: portable2 };
}
function studioLayoutSlots(layout2) {
  if (!object2(layout2) || layout2.version !== 1 || !Number.isSafeInteger(layout2.durationUs) || layout2.durationUs < 1 || !Array.isArray(layout2.layers) || layout2.layers.length > 96 || layout2.camera !== void 0 && !Array.isArray(layout2.camera) || layout2.stage !== void 0 && !Array.isArray(layout2.stage) || Object.keys(layout2).some((k) => !["version", "durationUs", "needsMask", "camera", "stage", "layers"].includes(k)))
    return bad2("is invalid or from another version");
  const slots =  new Map();
  for (const [i, layer2] of layout2.layers.entries()) {
    if (!object2(layer2) || "text" in layer2 || "mediaId" in layer2 || "active" in layer2) return bad2("contains example data");
    if (!["text", "badge", "image", "grid"].includes(layer2.kind)) continue;
    if (!("slot" in layer2) || typeof layer2.slot !== "string") return bad2("is missing a slot");
    const key = layer2.slot;
    const percent = /^percent(?:[2-9]|[1-9]\d)?$/.test(key);
    const valid = layer2.kind === "image" ? /^image[1-9]\d?$/.test(key) : layer2.kind === "grid" ? percent || /^count[1-9]\d?$/.test(key) : percent || (layer2.kind === "badge" ? /^badge[1-9]\d?$/ : /^text[1-9]\d?$/).test(key);
    if (!valid) return bad2("slot does not fit its layer");
    if ("sign" in layer2 && (!percent || layer2.sign !== "inline" && layer2.sign !== "only")) return bad2("has an invalid sign");
    if ("steps" in layer2 && (layer2.kind !== "text" || !layer2.staggerUs || !Number.isInteger(layer2.steps) || layer2.steps < 0 || layer2.steps > 255)) return bad2("has invalid letter timing");
    const kind = percent ? "percent" : layer2.kind === "image" ? "image" : layer2.kind === "grid" ? "count" : "text";
    const slot = slots.get(key) ?? { key, kind, layers: [], ...percent ? { max: 100 } : layer2.kind === "grid" ? { max: layer2.rows * layer2.columns } : {} };
    slot.layers.push(i);
    slots.set(key, slot);
  }
  if (layout2.needsMask !== mask(layout2.layers)) return bad2("mask dependency does not match the layers");
  return [...slots.values()];
}
function fitPhases(layer2, span, beats) {
  const enter = layer2.enterUs ?? 0, exit = layer2.exitUs ?? 0;
  const stagger = layer2.kind === "text" && beats ? layer2.staggerUs ?? 0 : 0;
  const needed = enter + exit + beats * stagger;
  const available = enter || exit ? span : span - 1;
  if (needed <= available) return {};
  const minimum = Number(enter > 0) + Number(exit > 0) + (stagger ? beats : 0);
  if (minimum > available) return bad2("occurrence is too short to keep distinct animation phases");
  const scale = (available - minimum) / (needed - minimum);
  const fit = (us) => 1 + Math.floor((us - 1) * scale);
  return { ...enter && { enterUs: fit(enter) }, ...exit && { exitUs: fit(exit) }, ...stagger && { staggerUs: fit(stagger) } };
}
function instantiateStudioLayout(layout2, durationUs, values, timing) {
  const slots = studioLayoutSlots(layout2);
  if (!Number.isSafeInteger(durationUs) || durationUs < 1 || !object2(values) || Object.keys(values).length !== slots.length)
    return bad2("needs a positive duration and exactly the named slot values");
  for (const { key, kind, max } of slots) {
    if (!Object.hasOwn(values, key)) return bad2("missing slot " + key);
    const v = values[key];
    if (kind === "text" ? typeof v !== "string" || !v.trim() || v.length > 512 : kind === "image" ? typeof v !== "string" || !/^m\d{1,16}-\d{1,2}$/.test(v) : typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > max) return bad2("invalid value for " + key);
  }
  if (timing !== void 0 && (!object2(timing) || Object.keys(timing).length !== 2 || !Number.isSafeInteger(timing.sourceAccentUs) || timing.sourceAccentUs <= 0 || timing.sourceAccentUs >= layout2.durationUs || !Number.isSafeInteger(timing.accentUs) || timing.accentUs <= 0 || timing.accentUs >= durationUs))
    return bad2("needs an interior accent in each occurrence");
  function at(us) {
    if (!timing) return Math.round(us / layout2.durationUs * durationUs);
    const { sourceAccentUs: source, accentUs: target } = timing;
    return us <= source ? Math.round(us / source * target) : target + Math.round((us - source) / (layout2.durationUs - source) * (durationUs - target));
  }
  function retime(keys) {
    let previous = -1;
    return keys.map((key) => {
      const atUs = at(key.atUs);
      if (timing && atUs <= previous) return bad2("keyframes collide after accent alignment");
      previous = atUs;
      return { ...key, atUs };
    });
  }
  const layers2 = layout2.layers.map((layer2) => {
    const startUs = at(layer2.startUs), endUs = at(layer2.endUs);
    if (timing && endUs <= startUs) return bad2("layer has no duration after accent alignment");
    const clock = (beats = 0) => ({
      startUs,
      endUs,
      ...timing ? fitPhases(layer2, endUs - startUs, beats) : {
        ...layer2.enterUs !== void 0 && { enterUs: at(layer2.startUs + layer2.enterUs) - startUs },
        ...layer2.exitUs !== void 0 && { exitUs: endUs - at(layer2.endUs - layer2.exitUs) }
      },
      ...layer2.keyframes && { keyframes: retime(layer2.keyframes) }
    });
    if (!("slot" in layer2)) return { ...layer2, ...clock() };
    const value = values[layer2.slot];
    if (layer2.kind === "image") {
      const { slot: _slot2, ...rest2 } = layer2;
      return { ...rest2, ...clock(), mediaId: value };
    }
    if (layer2.kind === "grid") {
      const { slot, ...rest2 } = layer2;
      return { ...rest2, ...clock(), active: slot.startsWith("percent") ? Math.round(Number(value) * layer2.rows * layer2.columns / 100) : value };
    }
    const { slot: _slot, sign, steps: original, ...rest } = layer2;
    const text3 = sign === "only" ? "%" : String(value) + (sign === "inline" ? "%" : "");
    if (layer2.kind !== "text" || !layer2.staggerUs) return { ...rest, ...clock(), text: text3 };
    const n = steps(text3, layer2.unit);
    const phases = clock(n);
    if (timing) return { ...rest, ...phases, text: text3 };
    const available = endUs - startUs - (phases.enterUs ?? 0) - (phases.exitUs ?? 0);
    const staggerUs = n > 0 ? Math.min(Math.floor(available / n), Math.round(at(layer2.staggerUs * (original || n)) / n)) : at(layer2.staggerUs);
    if (n > 0 && staggerUs < 1) return bad2("occurrence is too short for " + layer2.slot);
    return { ...rest, ...phases, text: text3, staggerUs };
  });
  return parseStudioComposition({
    layers: layers2,
    ...layout2.camera && { camera: retime(layout2.camera) },
    ...layout2.stage && { stage: retime(layout2.stage) }
  }, durationUs);
}
function validate(layout2) {
  const values = Object.fromEntries(studioLayoutSlots(layout2).map((s) => [
    s.key,
    s.kind === "text" ? "x" : s.kind === "image" ? "m0-0" : 0
  ]));
  instantiateStudioLayout(layout2, layout2.durationUs, values);
}
async function studioLayoutParams(layout2, maxFields) {
  validate(layout2);
  if (!Number.isInteger(maxFields) || maxFields < 1 || typeof CompressionStream === "undefined") return null;
  const json = new Blob([JSON.stringify(layout2, recode(false))]);
  if (json.size > limit) return null;
  const bytes = new Uint8Array(await new Response(json.stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  if (bytes.length > RECIPE_LIMITS.params * RECIPE_LIMITS.paramValue) return null;
  const payload2 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const content = "v1." + recipeSha256(payload2) + "." + payload2;
  const count = Math.ceil(content.length / RECIPE_LIMITS.paramValue);
  if (count > Math.min(maxFields, RECIPE_LIMITS.params)) return null;
  return Object.fromEntries(Array.from({ length: count }, (_, i) => [
    prefix + (i + 1),
    content.slice(i * RECIPE_LIMITS.paramValue, (i + 1) * RECIPE_LIMITS.paramValue)
  ]));
}
async function readStudioLayout(params) {
  if (!params) return null;
  const count = Object.keys(params).filter((k) => k.startsWith(prefix)).length;
  if (!count) return null;
  if (!studioLayoutDigest(params, false)) return bad2("is damaged or unsupported");
  const payload2 = Array.from({ length: count }, (_, i) => params[prefix + (i + 1)]).join("").split(".")[2];
  if (typeof DecompressionStream === "undefined") throw new RecipeError("UNAVAILABLE", "Studio layout requires a deflate decoder");
  try {
    const bytes = Uint8Array.from(atob(payload2.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size3 = 0, json = "";
    try {
      for (; ; ) {
        const { value, done } = await reader.read();
        if (done) break;
        size3 += value.byteLength;
        if (size3 > limit) return bad2("exceeds the decoded size limit");
        json += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel().catch(() => {
      });
    }
    const layout2 = JSON.parse(json + decoder.decode(), recode(true));
    validate(layout2);
    return layout2;
  } catch (error) {
    if (error instanceof RecipeError) throw error;
    return bad2("cannot decode data");
  }
}
var bad2, object2, mask, steps, titleKey, fields3, codes, prefix, limit, recode;
var init_studio_layout = __esm({
  "src/features/nle/recipes/studio-layout.ts"() {
    "use strict";
    init_core();
    init_studio_compositor_plan();
    bad2 = (message) => {
      throw new RecipeError("RECIPE_STUDIO_INVALID", "Studio layout " + message);
    };
    object2 = (v) => !!v && typeof v === "object" && !Array.isArray(v) && [null, Object.prototype].includes(Object.getPrototypeOf(v));
    mask = (layers2) => layers2.some((l) => l.behindPerson || l.kind === "silhouette" || l.kind === "text" && l.personOnly);
    steps = (text3, unit) => text3.split("\n").flatMap((line) => splitUnits(line, unit)).filter((s) => s.trim()).length - 1;
    titleKey = (layer2) => JSON.stringify([layer2.kind, layer2.startUs, layer2.endUs, layer2.text]);
    fields3 = "version durationUs needsMask camera stage layers startUs endUs enterUs exitUs staggerUs atUs x y scale angle ease opacity progress fill blur headroom kind slot sign steps color space behindPerson personOnly keyframes width height glow shadow weight font align outline outlineColor arc motion motionBlur unit tracking distance background radius pixelSize gradient points strokeWidth columns rows gap inactiveColor play edgeColor fit".split(" ");
    codes = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    prefix = "studio.layout.";
    limit = 65536;
    recode = (decode2) => (_, obj) => !object2(obj) ? obj : Object.fromEntries(Object.entries(obj).map(([key, v]) => {
      const k = decode2 ? key.length === 1 && fields3[codes.indexOf(key)] : codes[fields3.indexOf(key)];
      if (!k) return bad2("unknown field");
      return [k, v];
    }));
  }
});

init_core();

init_core();

var ERRORS = {
  ACCESS_CONFIRMATION_EXPIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access", "open_account"], "text": { "ru": "Срок подтверждения доступа истёк", "uk": "Термін підтвердження доступу минув", "en": "Access confirmation expired" }, "note": { "ru": "Обновите доступ в разделе «Аккаунт».", "uk": "Оновіть доступ у розділі «Обліковий запис».", "en": "Refresh access on the account page." } },
  ACCESS_REQUIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access", "open_account"], "text": { "ru": "Доступ не активирован", "uk": "Доступ не активовано", "en": "Access is not active" }, "note": { "ru": "Проверьте приглашение или право на пробный период в личном кабинете.", "uk": "Перевірте запрошення або право на пробний період в особистому кабінеті.", "en": "Check your invitation or your trial on the account page." } },
  ACCESS_REVOKED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account", "refresh_access"], "text": { "ru": "Доступ на этом компьютере отозван", "uk": "Доступ на цьому комп’ютері відкликано", "en": "Access on this computer was withdrawn" }, "note": { "ru": "Откройте личный кабинет или напишите в поддержку.", "uk": "Відкрийте особистий кабінет або напишіть у підтримку.", "en": "Open the account page or contact support." } },
  ACCOUNT_NOT_CONFIGURED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "В этой версии нет входа в аккаунт", "uk": "У цій версії немає входу в акаунт", "en": "This version has no account sign-in" }, "note": { "ru": "Установите обычную версию Sclyp с сайта.", "uk": "Встановіть звичайну версію Sclyp із сайту.", "en": "Install the regular version of Sclyp from the website." } },
  ACCOUNT_SERVICE_BUSY: { "domain": "account", "class": "busy", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": ["refresh_access"], "text": { "ru": "Sclyp ещё проверяет доступ", "uk": "Sclyp ще перевіряє доступ", "en": "Sclyp is still checking your access" }, "note": { "ru": "Подождите несколько секунд и повторите.", "uk": "Зачекайте кілька секунд і повторіть.", "en": "Wait a few seconds and try again." } },
  ACCOUNT_SERVICE_UNAVAILABLE: { "domain": "account", "class": "offline", "severity": "failed", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access"], "text": { "ru": "Sclyp не получил понятного ответа от сервиса аккаунтов", "uk": "Sclyp не отримав зрозумілої відповіді від сервісу акаунтів", "en": "Sclyp got no clear answer from the account service" }, "note": { "ru": "Проверьте в личном кабинете, прошло ли действие. Если нет, повторите через несколько минут.", "uk": "Перевірте в особистому кабінеті, чи пройшла дія. Якщо ні, повторіть за кілька хвилин.", "en": "Check on the account page whether it went through. If not, try again in a few minutes." } },
  ACCOUNT_STARTING: { "domain": "account", "class": "busy", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": ["refresh_access"], "text": { "ru": "Sclyp ещё проверяет доступ", "uk": "Sclyp ще перевіряє доступ", "en": "Sclyp is still checking your access" }, "note": { "ru": "Подождите несколько секунд и повторите.", "uk": "Зачекайте кілька секунд і повторіть.", "en": "Wait a few seconds and try again." } },
  AUTH_REPLAY_EXPIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Срок подтверждения сеанса истёк", "uk": "Термін підтвердження сеансу минув", "en": "Session confirmation expired" }, "note": { "ru": "Войдите в Sclyp и проверьте результат последнего действия.", "uk": "Увійдіть у Sclyp і перевірте результат останньої дії.", "en": "Sign in to Sclyp and check the result of your last action." } },
  CHECKOUT_TIMEOUT: { "domain": "account", "class": "busy", "severity": "failed", "scope": "account", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["refresh_access", "open_account"], "text": { "ru": "Платёжный сервис не ответил вовремя", "uk": "Платіжний сервіс не відповів вчасно", "en": "The payment service did not answer in time" }, "note": { "ru": "Счёт может появиться позже. Обновите доступ, прежде чем начинать другой платёж.", "uk": "Рахунок може з’явитися пізніше. Оновіть доступ, перш ніж починати інший платіж.", "en": "The invoice may still appear. Refresh access before you start another payment." } },
  CLOCK_SYNC_REQUIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access"], "text": { "ru": "Дата или время на компьютере неверные", "uk": "Дата або час на комп’ютері неправильні", "en": "The date or time on this computer is wrong" }, "note": { "ru": "Исправьте их в настройках системы и обновите доступ.", "uk": "Виправте їх у налаштуваннях системи й оновіть доступ.", "en": "Correct it in the system settings, then refresh access." } },
  CODE_INVALID_OR_EXPIRED: { "domain": "account", "class": "invalid_input", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Код неверный или его срок истёк", "uk": "Код неправильний або його термін минув", "en": "The code is wrong or has expired" }, "note": { "ru": "Запросите новый код.", "uk": "Запросіть новий код.", "en": "Request a new code." } },
  DEVICE_LIMIT_REACHED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Доступ уже занят другими компьютерами", "uk": "Доступ уже зайнятий іншими комп’ютерами", "en": "Your access is already used by other computers" }, "note": { "ru": "Освободите место для этого компьютера в личном кабинете.", "uk": "Звільніть місце для цього комп’ютера в особистому кабінеті.", "en": "Free a place for this computer on the account page." } },
  DEVICE_REVIEW_REQUIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Этот компьютер нужно проверить вручную", "uk": "Цей комп’ютер потрібно перевірити вручну", "en": "This computer needs a manual review" }, "note": { "ru": "Напишите в поддержку, чтобы активировать доступ.", "uk": "Напишіть у підтримку, щоб активувати доступ.", "en": "Contact support to activate access." } },
  DEVICE_TRANSFER_PENDING: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access"], "text": { "ru": "Перенос доступа с прежнего Mac не закончен", "uk": "Перенесення доступу з попереднього Mac не завершено", "en": "The move from your previous Mac is not finished" }, "note": { "ru": "Подключитесь к интернету и обновите доступ.", "uk": "Підключіться до інтернету й оновіть доступ.", "en": "Connect to the internet and refresh access." } },
  INVALID_INPUT: { "domain": "account", "class": "invalid_input", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Введённые данные не подходят", "uk": "Введені дані не підходять", "en": "The values entered do not fit" }, "note": { "ru": "Проверьте их и повторите.", "uk": "Перевірте їх і повторіть.", "en": "Check them and try again." } },
  LICENSE_RECOVERY_REQUIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access", "send_report"], "text": { "ru": "Подтверждение доступа на этом компьютере повреждено", "uk": "Підтвердження доступу на цьому комп’ютері пошкоджено", "en": "The access confirmation on this computer is damaged" }, "note": { "ru": "Обновите доступ. Новый код не нужен. Если не поможет, напишите в поддержку.", "uk": "Оновіть доступ. Новий код не потрібен. Якщо не допоможе, напишіть у підтримку.", "en": "Refresh access. You do not need a new code. If that does not help, contact support." } },
  NETWORK_UNAVAILABLE: { "domain": "account", "class": "offline", "severity": "failed", "scope": "account", "evidence": "environment", "retry": "same_request", "outcome": "repeat_safe", "actions": ["refresh_access"], "text": { "ru": "Нет связи с сервисом аккаунтов", "uk": "Немає зв’язку із сервісом акаунтів", "en": "Could not reach the account service" }, "note": { "ru": "Проверьте интернет и повторите. Монтаж работает и без сети.", "uk": "Перевірте інтернет і повторіть. Монтаж працює і без мережі.", "en": "Check your connection and try again. Editing works offline." } },
  NO_PENDING_CHECKOUT: { "domain": "account", "class": "conflict", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "На этом устройстве нет открытого счёта", "uk": "На цьому пристрої немає відкритого рахунку", "en": "There is no open invoice on this device" }, "note": { "ru": "Если вы начали оплату на другом устройстве, откройте счёт там.", "uk": "Якщо ви почали оплату на іншому пристрої, відкрийте рахунок там.", "en": "If you started payment on another device, open the invoice there." } },
  OFFER_UNAVAILABLE: { "domain": "account", "class": "unsupported", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Выбранный тариф больше недоступен", "uk": "Вибраний тариф більше недоступний", "en": "The selected plan is no longer available" }, "note": { "ru": "Обновите данные аккаунта и выберите доступный тариф.", "uk": "Оновіть дані облікового запису й виберіть доступний тариф.", "en": "Refresh your account and choose an available plan." } },
  PAYMENT_ALREADY_PENDING: { "domain": "account", "class": "conflict", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Прошлый счёт ещё открыт", "uk": "Попередній рахунок ще відкритий", "en": "The previous invoice is still open" }, "note": { "ru": "Проверьте его, прежде чем создавать новый.", "uk": "Перевірте його, перш ніж створювати новий.", "en": "Check it before you create a new one." } },
  PAYMENT_METHOD_CONFLICT: { "domain": "account", "class": "conflict", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Этот способ оплаты недоступен для вашего аккаунта", "uk": "Цей спосіб оплати недоступний для вашого облікового запису", "en": "This payment method is unavailable for your account" }, "note": { "ru": "Проверьте доступные способы оплаты и уже созданные заказы в личном кабинете.", "uk": "Перевірте доступні способи оплати й наявні замовлення в особистому кабінеті.", "en": "Check available payment methods and existing orders in your account." } },
  PAYMENT_PROVIDER_REFUSED: { "domain": "account", "class": "invalid_input", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Платёжный сервис отклонил счёт", "uk": "Платіжний сервіс відхилив рахунок", "en": "The payment service refused the invoice" }, "note": { "ru": "Деньги не списаны. Выберите другую монету или попробуйте позже.", "uk": "Гроші не списано. Виберіть іншу монету або спробуйте пізніше.", "en": "Nothing was charged. Choose another coin or try again later." } },
  PENDING_OPERATION: { "domain": "account", "class": "in_use", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Предыдущее действие с аккаунтом ещё не подтверждено", "uk": "Попередню дію з акаунтом ще не підтверджено", "en": "An earlier account action is not confirmed yet" }, "note": { "ru": "Обновите доступ на странице аккаунта и посмотрите, чем оно закончилось. Не платите и не активируйте второй раз.", "uk": "Оновіть доступ на сторінці акаунта й подивіться, чим вона завершилася. Не платіть і не активуйте вдруге.", "en": "Refresh your access on the account page and see how it ended. Do not pay or activate a second time." } },
  RATE_LIMITED: { "domain": "account", "class": "busy", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_ms", "retryAfterMs": 6e4, "outcome": "not_done", "actions": [], "text": { "ru": "Слишком много попыток подряд", "uk": "Забагато спроб поспіль", "en": "Too many attempts in a row" }, "note": { "ru": "Подождите минуту перед следующей.", "uk": "Зачекайте хвилину перед наступною.", "en": "Wait a minute before the next one." } },
  RETRY_REQUIRED: { "domain": "account", "class": "conflict", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access"], "text": { "ru": "Запрос к аккаунту устарел", "uk": "Запит до акаунта застарів", "en": "The account request went out of date" }, "note": { "ru": "Обновите доступ и посмотрите на состояние аккаунта. Если действие не выполнено, повторите его.", "uk": "Оновіть доступ і подивіться на стан акаунта. Якщо дію не виконано, повторіть її.", "en": "Refresh your access and look at the state of the account. If the action was not carried out, repeat it." } },
  SECURE_STORAGE_UNAVAILABLE: { "domain": "account", "class": "account", "severity": "failed", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Защищённое хранилище аккаунта недоступно", "uk": "Захищене сховище акаунта недоступне", "en": "The protected account storage is not available" }, "note": { "ru": "Перезапустите Sclyp и повторите.", "uk": "Перезапустіть Sclyp і повторіть.", "en": "Restart Sclyp and try again." } },
  SESSION_EXPIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Вход в аккаунт устарел", "uk": "Вхід в акаунт застарів", "en": "Your sign-in has expired" }, "note": { "ru": "Войдите снова. Проекты остаются на этом компьютере.", "uk": "Увійдіть знову. Проєкти залишаються на цьому комп’ютері.", "en": "Sign in again. Your projects stay on this computer." } },
  SIGN_IN_REQUIRED: { "domain": "account", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["open_account"], "text": { "ru": "Нужно войти в аккаунт", "uk": "Потрібно увійти в акаунт", "en": "You need to sign in" }, "note": { "ru": "Войдите снова и повторите действие.", "uk": "Увійдіть знову й повторіть дію.", "en": "Sign in again and repeat the action." } },
  BRIDGE_DISCONNECTED: { "domain": "adapter", "class": "offline", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Связь агента с Sclyp прервалась", "uk": "Зв’язок агента з Sclyp перервався", "en": "The agent lost its connection to Sclyp" }, "note": { "ru": "Агент подключится заново при следующей команде. Последнее действие могло успеть выполниться.", "uk": "Агент підключиться знову з наступною командою. Остання дія могла встигнути виконатися.", "en": "The agent reconnects with its next command. The last action may have gone through." } },
  BACKGROUND_PAUSED: { "domain": "bridge", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["show_background"], "text": { "ru": "Работа агента в фоне приостановлена", "uk": "Роботу агента у фоні призупинено", "en": "The agent's work in the background is paused" }, "note": { "ru": "Чтобы он продолжил, возобновите её в списке задач.", "uk": "Щоб він продовжив, відновіть її у списку завдань.", "en": "To let it continue, resume it in the list of tasks." } },
  BACKGROUND_TAKEN_OVER: { "domain": "bridge", "class": "in_use", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Вы взяли управление проектом на себя", "uk": "Ви взяли керування проєктом на себе", "en": "You have taken over the project" }, "note": { "ru": "Агент больше его не меняет. Чтобы вернуть ему проект, попросите его об этом.", "uk": "Агент більше його не змінює. Щоб повернути йому проєкт, попросіть його про це.", "en": "The agent no longer changes it. To hand it back, ask the agent." } },
  BACKGROUND_TARGET_LOST: { "domain": "bridge", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["show_background"], "text": { "ru": "Связь агента с фоновым проектом потеряна", "uk": "Зв’язок агента з фоновим проєктом втрачено", "en": "The agent lost its background project" }, "note": { "ru": "Откройте проект снова через агента и проверьте последнюю правку.", "uk": "Відкрийте проєкт знову через агента й перевірте останню правку.", "en": "Open the project again through the agent and check the last edit." } },
  BAD_REQUEST: { "domain": "bridge", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "params": { "parameter": "name" }, "agentPath": true, "text": { "ru": "Неверные параметры запроса", "uk": "Неправильні параметри запиту", "en": "The request parameters are invalid" }, "note": { "ru": "Проверьте имена и значения параметров.", "uk": "Перевірте назви та значення параметрів.", "en": "Check the parameter names and values." } },
  BRIDGE_UNAVAILABLE: { "domain": "bridge", "class": "offline", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Агент не может подключиться к Sclyp", "uk": "Агент не може підключитися до Sclyp", "en": "The agent cannot connect to Sclyp" }, "note": { "ru": "Проверьте, что Sclyp открыт и доступ для агентов включён. Если всё так, перезапустите Sclyp.", "uk": "Перевірте, що Sclyp відкрито й доступ для агентів увімкнено. Якщо все так, перезапустіть Sclyp.", "en": "Check that Sclyp is open and access for agents is on. If it is, restart Sclyp." } },
  BUSY: { "domain": "bridge", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 2e3, "outcome": "not_done", "actions": [], "text": { "ru": "Редактор занят другой задачей", "uk": "Редактор зайнятий іншим завданням", "en": "The editor is busy with another task" }, "note": { "ru": "Подождите, пока она закончится.", "uk": "Зачекайте, доки воно закінчиться.", "en": "Wait until it is finished." } },
  COMMAND_REJECTED: { "domain": "bridge", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Эту правку сделать нельзя: она нарушит монтаж", "uk": "Цю правку зробити не можна: вона порушить монтаж", "en": "This edit is not possible: it would break the timeline" }, "note": { "ru": "Ничего не изменилось. Попробуйте другое место или длину.", "uk": "Нічого не змінилося. Спробуйте інше місце або тривалість.", "en": "Nothing changed. Try another place or length." } },
  EDITOR_CRASHED: { "domain": "bridge", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "params": { "exitKind": "enum:exitKind" }, "text": { "ru": "Окно редактора аварийно закрылось", "uk": "Вікно редактора аварійно закрилося", "en": "The editor window crashed" }, "note": { "ru": "Откройте проект снова. Последние правки могли не сохраниться.", "uk": "Відкрийте проєкт знову. Останні правки могли не зберегтися.", "en": "Open the project again. The latest edits may be missing." } },
  EDITOR_DETACHED: { "domain": "bridge", "class": "conflict", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Пока шла команда, проект в редакторе закрылся или сменился", "uk": "Поки виконувалася команда, проєкт у редакторі закрився або змінився", "en": "The project in the editor closed or changed during the command" }, "note": { "ru": "Откройте нужный проект и проверьте, применилась ли последняя правка.", "uk": "Відкрийте потрібний проєкт і перевірте, чи застосувалася остання правка.", "en": "Open the right project and check whether the last edit was applied." } },
  EDITOR_NOT_READY: { "domain": "bridge", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Редактор ещё не открыт или не загрузился", "uk": "Редактор ще не відкрито або він не завантажився", "en": "The editor is not open or not loaded yet" }, "note": { "ru": "Откройте проект в Sclyp и дождитесь, пока он загрузится.", "uk": "Відкрийте проєкт у Sclyp і дочекайтеся, поки він завантажиться.", "en": "Open a project in Sclyp and wait until it has loaded." } },
  EDITOR_UNRESPONSIVE: { "domain": "bridge", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_ms", "retryAfterMs": 5e3, "outcome": "not_done", "actions": ["reload_editor"], "params": { "waitedMs": "count" }, "text": { "ru": "Редактор не отвечает", "uk": "Редактор не відповідає", "en": "The editor is not responding" }, "note": { "ru": "Подождите немного или перезагрузите редактор. Эта команда не выполнялась.", "uk": "Зачекайте трохи або перезавантажте редактор. Цю команду не виконано.", "en": "Wait a moment or reload the editor. This command was not run." } },
  INVALID_REQUEST: { "domain": "bridge", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "В команде неверные или неполные данные", "uk": "У команді неправильні або неповні дані", "en": "The command has wrong or missing values" }, "note": { "ru": "В таком виде она не пройдёт. Если это кнопка в Sclyp, обновите приложение.", "uk": "У такому вигляді вона не пройде. Якщо це кнопка в Sclyp, оновіть застосунок.", "en": "It cannot go through as it is. If it came from a button in Sclyp, update the app." } },
  LOCKED: { "domain": "bridge", "class": "permission", "severity": "refused", "scope": "track", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Дорожка заблокирована", "uk": "Доріжку заблоковано", "en": "The track is locked" }, "note": { "ru": "Снимите замок с дорожки и повторите.", "uk": "Зніміть замок із доріжки й повторіть.", "en": "Unlock the track and try again." } },
  MODE_REQUIRED: { "domain": "bridge", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нужно выбрать, что создать", "uk": "Потрібно вибрати, що створити", "en": "Choose what to create" }, "note": { "ru": "Выберите Reels или презентацию.", "uk": "Виберіть Reels або презентацію.", "en": "Pick Reels or a presentation." } },
  NOT_FOUND: { "domain": "bridge", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp не нашёл то, к чему относится команда", "uk": "Sclyp не знайшов те, чого стосується команда", "en": "Sclyp could not find what the command refers to" }, "note": { "ru": "Возможно, это уже удалили. Выберите заново и повторите.", "uk": "Можливо, це вже видалили. Виберіть заново й повторіть.", "en": "It may have been removed. Select it again and retry." } },
  OPERATION_ALREADY_APPLIED: { "domain": "bridge", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "document", "retry": "no", "outcome": "done", "actions": [], "params": { "seq": "count" }, "text": { "ru": "Эта правка уже применена", "uk": "Цю зміну вже застосовано", "en": "This edit was already applied" }, "note": { "ru": "Сверьте проект с журналом правок. Повторять действие не нужно.", "uk": "Звірте проєкт із журналом змін. Не повторюйте дію.", "en": "Check the project against the edit journal. Do not repeat the edit." } },
  OPERATION_CONFLICT: { "domain": "bridge", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Эта команда уже выполнялась с другими данными", "uk": "Ця команда вже виконувалася з іншими даними", "en": "This command already ran with other data" }, "note": { "ru": "Повторите действие как новое.", "uk": "Повторіть дію як нову.", "en": "Repeat the action as a new one." } },
  REVISION_CONFLICT: { "domain": "bridge", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проект изменился, пока готовилась правка", "uk": "Проєкт змінився, поки готувалася правка", "en": "The project changed while the edit was being prepared" }, "note": { "ru": "Повторите действие.", "uk": "Повторіть дію.", "en": "Repeat the action." } },
  SCOPE_MISMATCH: { "domain": "bridge", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Команда относится к другому ролику", "uk": "Команда стосується іншого ролика", "en": "The command belongs to another video" }, "note": { "ru": "Откройте нужный ролик и повторите.", "uk": "Відкрийте потрібний ролик і повторіть.", "en": "Open the right one and try again." } },
  TIMEOUT: { "domain": "bridge", "class": "busy", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "params": { "timeoutMs": "count" }, "text": { "ru": "Редактор не успел ответить", "uk": "Редактор не встиг відповісти", "en": "The editor did not answer in time" }, "note": { "ru": "Изменение могло примениться. Проверьте проект, прежде чем повторять.", "uk": "Зміна могла застосуватися. Перевірте проєкт, перш ніж повторювати.", "en": "The change may already be applied. Check the project before you repeat it." } },
  UNAVAILABLE: { "domain": "bridge", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "params": { "availableAssets": "list:id", "changedAssets": "list:id", "deniedAssets": "list:id", "mediaCode": "code", "missingAssets": "list:id" }, "text": { "ru": "Действие недоступно", "uk": "Дія недоступна", "en": "The operation is unavailable" }, "note": { "ru": "Проверьте состояние приложения.", "uk": "Перевірте стан програми.", "en": "Check the application status." } },
  UNSUPPORTED_MODE: { "domain": "bridge", "class": "unsupported", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Это действие не работает в открытом проекте", "uk": "Ця дія не працює у відкритому проєкті", "en": "This action does not work in the open project" }, "note": { "ru": "Откройте проект подходящего типа.", "uk": "Відкрийте проєкт відповідного типу.", "en": "Open a project of the right kind." } },
  USER_ACTION_REQUIRED: { "domain": "bridge", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["show_window"], "text": { "ru": "Агенту нужно, чтобы вы заглянули в окно Sclyp", "uk": "Агентові потрібно, щоб ви зазирнули у вікно Sclyp", "en": "The agent needs you to look at the Sclyp window" }, "note": { "ru": "Покажите окно фонового проекта через «Задачи» и посмотрите, что там: вопрос, несохранённые правки или ошибка.", "uk": "Покажіть вікно фонового проєкту через «Завдання» і подивіться, що там: питання, незбережені правки чи помилка.", "en": "Show the background project window from Tasks and see what it needs: a question, unsaved edits or an error." } },
  CAPTURE_ACCESS_DENIED: { "domain": "capture", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["open_account"], "text": { "ru": "Захват недоступен. Проверьте доступ в личном кабинете Sclyp.", "uk": "Захоплення недоступне. Перевірте доступ в особистому кабінеті Sclyp.", "en": "Capture is unavailable. Check your access in your Sclyp account." }, "note": { "ru": "Повторите попытку.", "uk": "Спробуйте ще раз.", "en": "Try again." } },
  CAPTURE_AREA_TOO_SMALL: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выделенная область слишком мала", "uk": "Виділена область надто мала", "en": "The selected area is too small" }, "note": { "ru": "Выделите область побольше.", "uk": "Виділіть більшу область.", "en": "Select a larger area." } },
  CAPTURE_BUSY: { "domain": "capture", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Сначала завершите текущий захват", "uk": "Спочатку завершіть поточне захоплення", "en": "Finish the current capture first" }, "note": { "ru": "Затем повторите действие.", "uk": "Потім повторіть дію.", "en": "Then repeat the action." } },
  CAPTURE_CAMERA_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Камера не добавлена в проект", "uk": "Камеру не додано до проєкту", "en": "The camera was not added to the project" }, "note": { "ru": "Проверьте камеру и разрешение на запись.", "uk": "Перевірте камеру й дозвіл на запис.", "en": "Check your camera and recording permissions." } },
  CAPTURE_COPY_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось скопировать снимок", "uk": "Не вдалося скопіювати знімок", "en": "Could not copy the capture" }, "note": { "ru": "Закройте программу, которая держит буфер обмена, и повторите.", "uk": "Закрийте програму, яка тримає буфер обміну, і повторіть.", "en": "Close the app that holds the clipboard and try again." } },
  CAPTURE_DISPLAY_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось получить снимок экрана", "uk": "Не вдалося отримати знімок екрана", "en": "Could not capture the screen" }, "note": { "ru": "Проверьте подключение экрана и повторите.", "uk": "Перевірте підключення екрана й повторіть.", "en": "Check the display and try again." } },
  CAPTURE_DISPLAY_GONE: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Выбранный экран уже недоступен", "uk": "Вибраний екран уже недоступний", "en": "The selected display is no longer available" }, "note": { "ru": "Проверьте подключение экрана и выберите область заново.", "uk": "Перевірте підключення екрана й виберіть область знову.", "en": "Check the display and select the area again." } },
  CAPTURE_DISPLAY_LIST_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось получить список экранов", "uk": "Не вдалося отримати список екранів", "en": "Could not get the display list" }, "note": { "ru": "Проверьте подключение экрана и повторите.", "uk": "Перевірте підключення екрана й повторіть.", "en": "Check the display and try again." } },
  CAPTURE_EXPIRED: { "domain": "capture", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Снимок экрана уже недоступен", "uk": "Знімок екрана вже недоступний", "en": "The screen capture is no longer available" }, "note": { "ru": "Сделайте снимок ещё раз.", "uk": "Зробіть знімок ще раз.", "en": "Take the capture again." } },
  CAPTURE_FOLDER_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось создать папку для снимков", "uk": "Не вдалося створити папку для знімків", "en": "Could not create the folder for captures" }, "note": { "ru": "Выберите другую папку в настройках снимков.", "uk": "Виберіть іншу папку в налаштуваннях знімків.", "en": "Choose another folder in the capture settings." } },
  CAPTURE_IMAGE_INVALID: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось открыть готовый снимок", "uk": "Не вдалося відкрити готовий знімок", "en": "Could not open the finished capture" }, "note": { "ru": "Сделайте снимок ещё раз.", "uk": "Зробіть знімок ще раз.", "en": "Take the capture again." } },
  CAPTURE_PERMISSION_DENIED: { "domain": "capture", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Разрешите запись экрана для Sclyp в настройках macOS и перезапустите приложение.", "uk": "Дозвольте запис екрана для Sclyp у параметрах macOS і перезапустіть застосунок.", "en": "Allow Sclyp to record the screen in macOS Privacy & Security, then restart the app." }, "note": { "ru": "Снова выберите область.", "uk": "Знову виберіть область.", "en": "Select the area again." } },
  CAPTURE_SAVE_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось сохранить снимок", "uk": "Не вдалося зберегти знімок", "en": "Could not save the capture" }, "note": { "ru": "Проверьте папку для снимков и свободное место.", "uk": "Перевірте папку для знімків і вільне місце.", "en": "Check the folder for captures and the free space." } },
  CAPTURE_WINDOW_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Окно выделения не открылось", "uk": "Вікно виділення не відкрилося", "en": "The selection window did not open" }, "note": { "ru": "Попробуйте ещё раз.", "uk": "Спробуйте ще раз.", "en": "Try again." } },
  CLIPBOARD_WRITE_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось записать в буфер обмена", "uk": "Не вдалося записати до буфера обміну", "en": "Could not write to the clipboard" }, "note": { "ru": "Закройте программу, которая держит буфер обмена, и повторите.", "uk": "Закрийте програму, яка тримає буфер обміну, і повторіть.", "en": "Close the app that holds the clipboard and try again." } },
  COLLAGE_CANVAS_SIZE_INVALID: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Такой размер холста не подходит", "uk": "Такий розмір полотна не підходить", "en": "This canvas size does not fit" }, "note": { "ru": "Задайте ширину и высоту больше нуля или уменьшите холст.", "uk": "Задайте ширину й висоту більше нуля або зменште полотно.", "en": "Set a width and a height above zero, or make the canvas smaller." } },
  COLLAGE_COPY_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось скопировать группу снимков", "uk": "Не вдалося скопіювати групу знімків", "en": "Could not copy the capture group" }, "note": { "ru": "Закройте программу, которая держит буфер обмена, и повторите.", "uk": "Закрийте програму, яка тримає буфер обміну, і повторіть.", "en": "Close the app that holds the clipboard and try again." } },
  COLLAGE_CROP_EMPTY: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "В выбранной области нет фрагментов", "uk": "У вибраній області немає фрагментів", "en": "The selected area does not contain any items" }, "note": { "ru": "Выберите область с фрагментами.", "uk": "Виберіть область із фрагментами.", "en": "Select an area that has items." } },
  COLLAGE_CROP_INVALID: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Область обрезки выходит за границы", "uk": "Область обрізання виходить за межі", "en": "The crop is outside the bounds" }, "note": { "ru": "Уменьшите область обрезки.", "uk": "Зменште область обрізання.", "en": "Make the crop area smaller." } },
  COLLAGE_EMPTY: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Группа снимков пуста", "uk": "Група знімків порожня", "en": "The capture group is empty" }, "note": { "ru": "Добавьте в неё хотя бы один снимок.", "uk": "Додайте до неї хоча б один знімок.", "en": "Add at least one capture to it." } },
  COLLAGE_FOLDER_MISSING: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Группа слоёв не найдена", "uk": "Групу шарів не знайдено", "en": "The layer group was not found" }, "note": { "ru": "Выберите группу слоёв заново.", "uk": "Виберіть групу шарів знову.", "en": "Select the layer group again." } },
  COLLAGE_FOLDER_NAME_INVALID: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Такое название группы слоёв не подходит", "uk": "Така назва групи шарів не підходить", "en": "This layer group name does not fit" }, "note": { "ru": "Введите от 1 до 48 символов.", "uk": "Введіть від 1 до 48 символів.", "en": "Enter 1 to 48 characters." } },
  COLLAGE_ITEM_MISSING: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Фрагмент группы не найден", "uk": "Фрагмент групи не знайдено", "en": "The group item was not found" }, "note": { "ru": "Выберите фрагмент заново.", "uk": "Виберіть фрагмент знову.", "en": "Select the item again." } },
  COLLAGE_ITEM_SIZE_INVALID: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Такой размер слоя не подходит", "uk": "Такий розмір шару не підходить", "en": "This layer size does not fit" }, "note": { "ru": "Задайте ширину и высоту больше нуля или уменьшите слой.", "uk": "Задайте ширину й висоту більше нуля або зменште шар.", "en": "Set a width and a height above zero, or make the layer smaller." } },
  COLLAGE_ITEM_TOO_FAR: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Фрагмент перемещён слишком далеко", "uk": "Фрагмент переміщено надто далеко", "en": "The item was moved too far away" }, "note": { "ru": "Поставьте его ближе к остальным.", "uk": "Поставте його ближче до інших.", "en": "Place it closer to the others." } },
  COLLAGE_LAYER_LOCKED: { "domain": "capture", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Слой закреплён", "uk": "Шар закріплено", "en": "The layer is locked" }, "note": { "ru": "Снимите блокировку слоя и повторите.", "uk": "Зніміть блокування шару й повторіть.", "en": "Unlock the layer and try again." } },
  COLLAGE_SELECTION_TOO_SMALL: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Выбрано меньше двух слоёв", "uk": "Вибрано менше двох шарів", "en": "Fewer than two layers are selected" }, "note": { "ru": "Выберите хотя бы два слоя и повторите.", "uk": "Виберіть щонайменше два шари й повторіть.", "en": "Select at least two layers and try again." } },
  COLLAGE_TOO_LARGE: { "domain": "capture", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Группа стала слишком большой", "uk": "Група стала надто великою", "en": "The group became too large" }, "note": { "ru": "Уменьшите расстояния или сохраните и очистите её.", "uk": "Зменште відстані або збережіть і очистьте її.", "en": "Reduce the gaps, or save and clear it." } },
  IMAGE_OPEN_FAILED: { "domain": "capture", "class": "unsupported", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось открыть изображение", "uk": "Не вдалося відкрити зображення", "en": "Could not open the image" }, "note": { "ru": "Проверьте файл или выберите другой.", "uk": "Перевірте файл або виберіть інший.", "en": "Check the file or choose another one." } },
  OCR_ENGINE_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Не удалось загрузить распознавание текста", "uk": "Не вдалося завантажити розпізнавання тексту", "en": "Could not load text recognition" }, "note": { "ru": "Перезапустите Sclyp и повторите.", "uk": "Перезапустіть Sclyp і повторіть.", "en": "Restart Sclyp and try again." } },
  OCR_FAILED: { "domain": "capture", "class": "internal", "severity": "failed", "scope": "app", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Ошибка распознавания текста", "uk": "Помилка розпізнавання тексту", "en": "Text recognition failed" }, "note": { "ru": "Выделите текст ещё раз.", "uk": "Виділіть текст ще раз.", "en": "Select the text again." } },
  OCR_GROUP_CLEARED: { "domain": "capture", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Группа уже очищена, результат не добавлен", "uk": "Групу вже очищено, результат не додано", "en": "The group was already cleared, so the result was not added" }, "note": { "ru": "Распознайте текст ещё раз.", "uk": "Розпізнайте текст ще раз.", "en": "Recognize the text again." } },
  OCR_MODELS_MISSING: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["send_report"], "text": { "ru": "Модели распознавания текста не найдены", "uk": "Моделі розпізнавання тексту не знайдено", "en": "The text recognition models were not found" }, "note": { "ru": "Переустановите Sclyp, чтобы вернуть их.", "uk": "Перевстановіть Sclyp, щоб повернути їх.", "en": "Reinstall Sclyp to bring them back." } },
  OCR_NO_RESULT: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Результатов пока нет", "uk": "Результатів поки немає", "en": "There are no results yet" }, "note": { "ru": "Сначала распознайте текст.", "uk": "Спочатку розпізнайте текст.", "en": "Recognize some text first." } },
  OCR_TEXT_NOT_FOUND: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Текст не найден", "uk": "Текст не знайдено", "en": "No text found" }, "note": { "ru": "Выделите область, где текст виден целиком.", "uk": "Виділіть область, де текст видно повністю.", "en": "Select an area that shows the whole text." } },
  RECENT_FILE_GONE: { "domain": "capture", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Файл больше не существует", "uk": "Файл більше не існує", "en": "The file no longer exists" }, "note": { "ru": "Проверьте, не перемещён ли он.", "uk": "Перевірте, чи його не переміщено.", "en": "Check whether it was moved." } },
  RECENT_FILE_NOT_IMAGE: { "domain": "capture", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Действие доступно только для изображений", "uk": "Дія доступна лише для зображень", "en": "This action is available only for images" }, "note": { "ru": "Выберите снимок.", "uk": "Виберіть знімок.", "en": "Choose a capture." } },
  RECENT_FILE_OUTSIDE: { "domain": "capture", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Файл находится вне выбранных папок Sclyp", "uk": "Файл розташований поза вибраними папками Sclyp", "en": "The file is outside the selected Sclyp folders" }, "note": { "ru": "Верните его в папку снимков или записей.", "uk": "Поверніть його до папки знімків або записів.", "en": "Move it back to the folder for captures or recordings." } },
  RECENT_FILE_UNSUPPORTED: { "domain": "capture", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Файл не существует или имеет неподдерживаемый формат", "uk": "Файл не існує або має непідтримуваний формат", "en": "The file does not exist or has an unsupported format" }, "note": { "ru": "Выберите другой файл.", "uk": "Виберіть інший файл.", "en": "Choose another file." } },
  CAPTION_FONT_UNAVAILABLE: { "domain": "export", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось загрузить шрифт субтитров", "uk": "Не вдалося завантажити шрифт субтитрів", "en": "The caption font could not be loaded" }, "note": { "ru": "Запустите экспорт ещё раз.", "uk": "Запустіть експорт ще раз.", "en": "Start the export again." } },
  CAPTION_PREPARATION_STALLED: { "domain": "export", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Подготовка субтитров зависла", "uk": "Підготовка субтитрів зависла", "en": "Preparing the captions stalled" }, "note": { "ru": "Запустите экспорт ещё раз.", "uk": "Запустіть експорт ще раз.", "en": "Start the export again." } },
  EXPORT_AUDIO_CLIP_SKIPPED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["show_clip"], "text": { "ru": "Видео сохранено без звука указанных клипов", "uk": "Відео збережено без звуку зазначених кліпів", "en": "The video was saved without sound from the listed clips" }, "note": { "ru": "Проверьте эти клипы перед публикацией.", "uk": "Перевірте ці кліпи перед публікацією.", "en": "Check these clips before publishing." } },
  EXPORT_AUDIO_FAILED: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Не удалось собрать звуковую дорожку", "uk": "Не вдалося зібрати звукову доріжку", "en": "The audio track could not be rendered" }, "note": { "ru": "Готовые фрагменты видео сохранены. Отправьте отчёт в поддержку.", "uk": "Готові фрагменти відео збережено. Надішліть звіт до служби підтримки.", "en": "Finished video segments are saved. Send a report to support." } },
  EXPORT_BITRATE_EXCEEDED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "done", "actions": [], "params": { "measuredKbps": "count", "requestedKbps": "count" }, "text": { "ru": "Битрейт видео вышел выше заданного: {measuredKbps} вместо {requestedKbps} кбит/с", "uk": "Бітрейт відео вийшов вищим за заданий: {measuredKbps} замість {requestedKbps} кбіт/с", "en": "The video bitrate came out above the requested one: {measuredKbps} instead of {requestedKbps} kbps" }, "note": { "ru": "Файл сохранён. Он больше, чем обещал расчёт размера.", "uk": "Файл збережено. Він більший, ніж обіцяв розрахунок розміру.", "en": "The file is saved. It is larger than the estimated size." } },
  EXPORT_BITRATE_TOO_LOW: { "domain": "export", "class": "invalid_input", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "not_done", "actions": ["send_report"], "params": { "requestedKbps": "count" }, "text": { "ru": "Проверка картинки не прошла при битрейте {requestedKbps} кбит/с", "uk": "Перевірка картинки не пройшла за бітрейту {requestedKbps} кбіт/с", "en": "The picture check failed at a bitrate of {requestedKbps} kbps" }, "note": { "ru": "Скорее всего, битрейт слишком мал: увеличьте его либо уменьшите разрешение или частоту кадров. Если ошибка остаётся и при высоком битрейте, отправьте отчёт.", "uk": "Найімовірніше, бітрейт замалий: збільште його або зменште роздільність чи частоту кадрів. Якщо помилка лишається і за високого бітрейту, надішліть звіт.", "en": "Most likely the bitrate is too low for this footage: raise it, or lower the resolution or frame rate. If it also fails at a high bitrate, send a report." } },
  EXPORT_CLICK_PLAN_INVALID: { "domain": "export", "class": "invalid_input", "severity": "refused", "scope": "job", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["reload_editor", "send_report"], "text": { "ru": "Не удалось подготовить звуки щелчков для экспорта", "uk": "Не вдалося підготувати звуки клацань до експорту", "en": "Could not prepare click sounds for export" }, "note": { "ru": "Сохраните проект, заново откройте его и повторите экспорт. Отчёт можно отправить вручную.", "uk": "Збережіть проєкт, відкрийте його ще раз і повторіть експорт. Звіт можна надіслати вручну.", "en": "Save and reopen the project, then export again. You can send a report if you choose." } },
  EXPORT_COMPUTER_BUSY: { "domain": "export", "class": "busy", "severity": "failed", "scope": "job", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e4, "outcome": "not_done", "actions": [], "text": { "ru": "Компьютер занят другими программами", "uk": "Комп'ютер зайнятий іншими програмами", "en": "The computer is busy with other programs" }, "note": { "ru": "Экспорт пойдёт дальше сам. Если закрыть тяжёлые программы, это будет быстрее.", "uk": "Експорт піде далі сам. Якщо закрити важкі програми, це буде швидше.", "en": "The export goes on by itself. Closing heavy programs makes it faster." } },
  EXPORT_DESTINATION_BUSY: { "domain": "export", "class": "busy", "severity": "refused", "scope": "job", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 5e3, "outcome": "not_done", "actions": [], "params": { "name": "name" }, "agentPath": true, "text": { "ru": "Файл «{name}» уже экспортируется или ещё закрывается", "uk": "Файл «{name}» уже експортується або ще закривається", "en": "The file “{name}” is being exported, or is still closing" }, "note": { "ru": "Повторите чуть позже. Если файл всё ещё занят, выберите другое имя.", "uk": "Повторіть трохи пізніше. Якщо файл досі зайнятий, виберіть іншу назву.", "en": "Try again in a moment. If the file is still busy, choose another name." } },
  EXPORT_DEVICE_LOST: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Во время экспорта пропал доступ к видеокарте", "uk": "Під час експорту втрачено доступ до відеокарти", "en": "The export lost access to the graphics device" }, "note": { "ru": "Готовые части сохранены. Повторите экспорт.", "uk": "Готові частини збережено. Повторіть експорт.", "en": "Finished parts are kept. Retry the export." } },
  EXPORT_DISK_FULL: { "domain": "export", "class": "disk_full", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk", "resume_export"], "params": { "availableBytes": "count", "requiredBytes": "count" }, "text": { "ru": "Для экспорта не хватает места на диске", "uk": "Для експорту бракує місця на диску", "en": "There is not enough disk space for the export" }, "note": { "ru": "Освободите место и запустите экспорт снова. Готовые части не пропадут.", "uk": "Звільніть місце й запустіть експорт знову. Готові частини не зникнуть.", "en": "Free some space and start the export again. Finished parts are not lost." } },
  EXPORT_ENCODER_CHANGED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp начал экспорт заново с другим кодировщиком", "uk": "Sclyp почав експорт знову з іншим кодувальником", "en": "Sclyp restarted the export with a different encoder" }, "note": { "ru": "Размер кадра и частота кадров остались прежними.", "uk": "Розмір кадру та частота кадрів залишилися ті самі.", "en": "The frame size and frame rate are unchanged." } },
  EXPORT_ENCODER_PROFILE_CHANGED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp начал экспорт заново с автоматическим выбором профиля", "uk": "Sclyp почав експорт знову з автоматичним вибором профілю", "en": "Sclyp restarted the export with automatic profile selection" }, "note": { "ru": "Разрешение, частота кадров и битрейт остались прежними.", "uk": "Роздільність, частота кадрів і бітрейт залишилися ті самі.", "en": "Resolution, frame rate and bitrate are unchanged." } },
  EXPORT_ENCODER_SESSION_LOST: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Кодировщик перестал записывать видео", "uk": "Кодувальник перестав записувати відео", "en": "The encoder stopped writing video" }, "note": { "ru": "Готовые части сохранены. Повторите экспорт.", "uk": "Готові частини збережено. Повторіть експорт.", "en": "Finished parts are kept. Retry the export." } },
  EXPORT_ENCODER_UNAVAILABLE: { "domain": "export", "class": "unsupported", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Не удалось запустить кодировщик видео", "uk": "Не вдалося запустити кодувальник відео", "en": "The video encoder could not start" }, "note": { "ru": "Проверьте настройки экспорта и закройте другие программы записи.", "uk": "Перевірте налаштування експорту та закрийте інші програми запису.", "en": "Check export settings and close other recording apps." } },
  EXPORT_FAILED: { "domain": "export", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось закончить экспорт", "uk": "Не вдалося завершити експорт", "en": "The export could not be finished" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  EXPORT_FRAME_LAYER_MISSING: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "resume_export", "send_report"], "text": { "ru": "В одном месте экспорт не смог нарисовать слой", "uk": "В одному місці експорт не зміг намалювати шар", "en": "The export could not draw a layer in one place" }, "note": { "ru": "Посмотрите этот клип, затем продолжите экспорт.", "uk": "Перегляньте цей кліп, потім продовжіть експорт.", "en": "Look at that clip, then continue the export." } },
  EXPORT_FRAME_SERVICE_UNAVAILABLE: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "subsystem", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Не удалось получить кадр", "uk": "Не вдалося отримати кадр", "en": "Sclyp could not render the frame" }, "note": { "ru": "Продолжайте монтаж. Если ошибка повторится, можно отправить отчёт в поддержку.", "uk": "Продовжуйте монтаж. Якщо помилка повториться, можна надіслати звіт до служби підтримки.", "en": "You can keep editing. If this happens again, you can send a report to support." } },
  EXPORT_FRAME_TIMEOUT: { "domain": "export", "class": "busy", "severity": "failed", "scope": "subsystem", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Sclyp не успел подготовить кадр за пять секунд", "uk": "Sclyp не встиг підготувати кадр за п’ять секунд", "en": "Sclyp could not render the frame within five seconds" }, "note": { "ru": "Попробуйте получить этот кадр ещё раз.", "uk": "Спробуйте отримати цей кадр ще раз.", "en": "Try capturing this frame again." } },
  EXPORT_HAS_PROBLEMS: { "domain": "export", "class": "degraded", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["export_degraded", "show_clip"], "text": { "ru": "В видео не попадёт часть монтажа", "uk": "У відео не потрапить частина монтажу", "en": "The video would miss a part of your edit" }, "note": { "ru": "Исправьте проблемы из списка или экспортируйте без этих частей.", "uk": "Виправте проблеми зі списку або експортуйте без цих частин.", "en": "Fix the problems in the list or export without those parts." } },
  EXPORT_JOIN_FAILED: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Не удалось соединить фрагменты видео", "uk": "Не вдалося з’єднати фрагменти відео", "en": "The video segments could not be joined" }, "note": { "ru": "Готовые фрагменты сохранены. Повторите экспорт.", "uk": "Готові фрагменти збережено. Повторіть експорт.", "en": "The finished segments are saved. Retry the export." } },
  EXPORT_KEY_MISMATCH: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Сохранённый фрагмент не прошёл проверку", "uk": "Збережений фрагмент не пройшов перевірку", "en": "A saved segment did not pass verification" }, "note": { "ru": "Sclyp создаст его заново и продолжит экспорт.", "uk": "Sclyp створить його знову й продовжить експорт.", "en": "Sclyp will render it again and continue the export." } },
  EXPORT_MATTE_STALE: { "domain": "export", "class": "conflict", "severity": "refused", "scope": "asset", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "name": "name" }, "agentPath": true, "text": { "ru": "Вырезка человека из «{name}» не совпадает с видео по времени", "uk": "Вирізка людини з «{name}» не збігається з відео за часом", "en": "The cut-out person from “{name}” is out of step with the video" }, "note": { "ru": "Вырезка сделана старой версией Sclyp. Создайте её заново и повторите экспорт.", "uk": "Вирізку зроблено старою версією Sclyp. Створіть її знову й повторіть експорт.", "en": "It was made by an old version of Sclyp. Make the cut-out again, then export." } },
  EXPORT_MEDIA_WENT_OFFLINE: { "domain": "export", "class": "not_found", "severity": "failed", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink", "resume_export"], "text": { "ru": "Исходный файл стал недоступен", "uk": "Вихідний файл став недоступним", "en": "A source file went offline" }, "note": { "ru": "Укажите исходный файл и продолжите экспорт.", "uk": "Укажіть вихідний файл і продовжте експорт.", "en": "Locate the original file and resume export." } },
  EXPORT_OUTPUT_INVALID: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Готовое видео не прошло проверку", "uk": "Готове відео не пройшло перевірку", "en": "The exported video did not pass verification" }, "note": { "ru": "Sclyp не заменил файл. Повторите экспорт.", "uk": "Sclyp не замінив файл. Повторіть експорт.", "en": "Sclyp left the destination unchanged. Retry the export." } },
  EXPORT_RATE_CONTROL_REFUSED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Кодировщик не принял настройки кодирования", "uk": "Кодувальник не прийняв налаштування кодування", "en": "The encoder did not accept the encoding settings" }, "note": { "ru": "Файл сохранён. Его битрейт и размер могут отличаться от выбранных.", "uk": "Файл збережено. Його бітрейт і розмір можуть відрізнятися від вибраних.", "en": "The file is saved. Its bitrate and size may differ from what you chose." } },
  EXPORT_READS_FROM_START: { "domain": "export", "class": "busy", "severity": "failed", "scope": "job", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e4, "outcome": "not_done", "actions": [], "text": { "ru": "Запись читается с самого начала", "uk": "Запис читається від самого початку", "en": "Reading the recording from its start" }, "note": { "ru": "В этом файле почти нет ключевых кадров, поэтому экспорт идёт дольше. Дождитесь его.", "uk": "У цьому файлі майже немає ключових кадрів, тому експорт триває довше. Дочекайтеся його.", "en": "This file has almost no key frames, so the export takes longer. Wait for it." } },
  EXPORT_SCRATCH_RESET: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось восстановить ход экспорта", "uk": "Не вдалося відновити перебіг експорту", "en": "The saved export progress could not be restored" }, "note": { "ru": "Sclyp выполнит экспорт с начала.", "uk": "Sclyp виконає експорт від початку.", "en": "Sclyp will start the export from the beginning." } },
  EXPORT_SEGMENT_UNRENDERABLE: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "show_clip", "send_report"], "params": { "segment": "count", "segmentsDone": "count", "segmentsTotal": "count" }, "text": { "ru": "Часть ролика не удалось экспортировать", "uk": "Частину ролика не вдалося експортувати", "en": "A part of the video could not be exported" }, "note": { "ru": "Готовые части сохранены. Исправьте указанный клип и продолжите.", "uk": "Готові частини збережено. Виправте вказаний кліп і продовжіть.", "en": "The finished parts are kept. Fix the named clip and continue." } },
  EXPORT_SETTING_INVALID: { "domain": "export", "class": "invalid_input", "severity": "refused", "scope": "job", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "conflictsWith": "enum:exportSetting", "maximumKbps": "count", "minimumKbps": "count", "minimumMb": "count", "setting": "enum:exportSetting" }, "text": { "ru": "Экспорт с такими настройками невозможен", "uk": "Експорт із такими налаштуваннями неможливий", "en": "An export with these settings is not possible" }, "note": { "ru": "Измените настройки экспорта и повторите.", "uk": "Змініть налаштування експорту й повторіть.", "en": "Change the export settings and try again." } },
  EXPORT_SIZE_UNSUPPORTED: { "domain": "export", "class": "unsupported", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "params": { "height": "count", "width": "count" }, "text": { "ru": "Видео {width}×{height} не может записать ни один кодировщик", "uk": "Відео {width}×{height} не може записати жоден кодувальник", "en": "No encoder here can write a video of {width}×{height}" }, "note": { "ru": "Выберите меньшее разрешение или уменьшите холст.", "uk": "Виберіть меншу роздільність або зменште полотно.", "en": "Choose a lower resolution or make the canvas smaller." } },
  EXPORT_SOUND_MEMORY_BUSY: { "domain": "export", "class": "busy", "severity": "failed", "scope": "job", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e4, "outcome": "not_done", "actions": ["resume_export"], "text": { "ru": "Память для звука занята другими видео", "uk": "Пам'ять для звуку зайнята іншими відео", "en": "Other videos are using the memory for sound" }, "note": { "ru": "Остановите воспроизведение в других окнах или дождитесь другого экспорта и запустите этот снова. Готовые части не пропадут.", "uk": "Зупиніть відтворення в інших вікнах або дочекайтеся іншого експорту й запустіть цей знову. Готові частини не зникнуть.", "en": "Pause the other windows or wait for the other export, then start this one again. Finished parts are not lost." } },
  EXPORT_SOUND_MEMORY_LOW: { "domain": "export", "class": "busy", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["resume_export"], "text": { "ru": "Компьютеру не хватает свободной памяти для звука", "uk": "Комп'ютеру бракує вільної пам'яті для звуку", "en": "The computer has too little free memory for the sound" }, "note": { "ru": "Звуку большой записи нужно около 6 ГБ свободной памяти. Закройте другие программы и запустите снова. Готовые части не пропадут.", "uk": "Звуку великого запису потрібно близько 6 ГБ вільної пам'яті. Закрийте інші програми й запустіть знову. Готові частини не зникнуть.", "en": "The sound of a large recording needs about 6 GB of free memory. Close other programs, then start again. Finished parts are not lost." } },
  EXPORT_SOURCE_READ_TOO_LONG: { "domain": "export", "class": "unsupported", "severity": "failed", "scope": "asset", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Одна запись читается слишком долго", "uk": "Один запис читається надто довго", "en": "One recording takes too long to read" }, "note": { "ru": "В ней почти нет ключевых кадров, а нужное место далеко от начала. Пересохраните её с ключевыми кадрами и замените файл.", "uk": "У ньому майже немає ключових кадрів, а потрібне місце далеко від початку. Перезбережіть його з ключовими кадрами та замініть файл.", "en": "It has almost no key frames, and the part you use is far from its start. Save it again with key frames and replace the file." } },
  EXPORT_SYSTEM_SLEPT: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Экспорт продолжился после сна компьютера", "uk": "Експорт продовжився після сну комп’ютера", "en": "Export resumed after the computer woke up" }, "note": { "ru": "Sclyp заново обработал прерванный фрагмент.", "uk": "Sclyp повторно обробив перерваний фрагмент.", "en": "Sclyp rendered the interrupted part again." } },
  EXPORT_TARGET_SIZE_EXCEEDED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "done", "actions": [], "params": { "actualMb": "count", "targetMb": "count" }, "text": { "ru": "Файл больше цели: {actualMb} МБ вместо {targetMb} МБ", "uk": "Файл більший за ціль: {actualMb} МБ замість {targetMb} МБ", "en": "The file came out larger than the target: {actualMb} MB instead of {targetMb} MB" }, "note": { "ru": "Файл сохранён. Если размер важен, задайте меньше и экспортируйте снова.", "uk": "Файл збережено. Якщо розмір важливий, задайте менший і експортуйте знову.", "en": "The file is saved. If the size matters, set a smaller one and export again." } },
  EXPORT_TEXT_RASTER_TIMEOUT: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["show_window", "resume_export"], "text": { "ru": "Не удалось подготовить текст клипа", "uk": "Не вдалося підготувати текст кліпу", "en": "The clip's text was not ready in time" }, "note": { "ru": "Откройте окно проекта и продолжите экспорт. Готовые части сохранены.", "uk": "Відкрийте вікно проєкту й продовжте експорт. Готові частини збережено.", "en": "Show the project window and resume the export. Finished segments are saved." } },
  EXPORT_TIMELINE_EMPTY: { "domain": "export", "class": "invalid_input", "severity": "refused", "scope": "job", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "В монтаже пока нечего экспортировать", "uk": "У монтажі поки немає чого експортувати", "en": "There is nothing to export yet" }, "note": { "ru": "Добавьте клипы на таймлайн и повторите экспорт.", "uk": "Додайте кліпи на таймлайн і повторіть експорт.", "en": "Add clips to the timeline, then export again." } },
  EXPORT_WORKER_CRASHED: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Обработка видео прервалась", "uk": "Обробка відео перервалася", "en": "Video rendering stopped unexpectedly" }, "note": { "ru": "Готовые части сохранены. Повторите экспорт.", "uk": "Готові частини збережено. Повторіть експорт.", "en": "Finished parts are kept. Retry the export." } },
  EXPORT_WORKER_STALLED: { "domain": "export", "class": "degraded", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_export", "send_report"], "text": { "ru": "Обработка кадра заняла слишком много времени", "uk": "Обробка кадру тривала надто довго", "en": "Rendering a frame took too long" }, "note": { "ru": "Готовые части сохранены. Повторите экспорт.", "uk": "Готові частини збережено. Повторіть експорт.", "en": "Finished parts are kept. Retry the export." } },
  LOUDNESS_TARGET_MISSED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Громкость файла не попала в заданную", "uk": "Гучність файлу не збіглася із заданою", "en": "The loudness of the file missed the target" }, "note": { "ru": "Файл сохранён. Проверьте звук перед публикацией.", "uk": "Файл збережено. Перевірте звук перед публікацією.", "en": "The file is saved. Check the sound before you publish it." } },
  LOUDNESS_TOO_SHORT: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Звук слишком короткий, чтобы выровнять громкость", "uk": "Звук надто короткий, щоб вирівняти гучність", "en": "The sound is too short to level its loudness" }, "note": { "ru": "Файл сохранён с исходной громкостью.", "uk": "Файл збережено з вихідною гучністю.", "en": "The file is saved with its original loudness." } },
  OUTPUT_UNVERIFIED: { "domain": "export", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["show_in_folder"], "text": { "ru": "Видео сохранено, но его проверка не успела закончиться", "uk": "Відео збережено, але його перевірка не встигла закінчитися", "en": "The video is saved, but its check did not finish in time" }, "note": { "ru": "Просмотрите файл целиком, прежде чем публиковать.", "uk": "Перегляньте файл повністю, перш ніж публікувати.", "en": "Play the whole file before you publish it." } },
  FS_DISK_FULL: { "domain": "fs", "class": "disk_full", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk"], "text": { "ru": "На диске закончилось место", "uk": "На диску закінчилося місце", "en": "The disk is full" }, "note": { "ru": "Освободите место на этом диске и повторите.", "uk": "Звільніть місце на цьому диску й повторіть.", "en": "Free some space on that disk and try again." } },
  FS_INVALID_PATH: { "domain": "fs", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Неверное имя файла или путь к нему", "uk": "Неправильна назва файлу або шлях до нього", "en": "The file name or path is invalid" }, "note": { "ru": "Проверьте символы в имени файла и выберите папку заново.", "uk": "Перевірте символи в назві файлу та виберіть папку знову.", "en": "Check the characters in the file name and select the folder again." } },
  FS_IN_USE: { "domain": "fs", "class": "in_use", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Файл занят", "uk": "Файл зайнятий", "en": "The file is in use" }, "note": { "ru": "Закройте файл в другой программе и повторите.", "uk": "Закрийте файл в іншій програмі й повторіть.", "en": "Close the file in the other app and try again." } },
  FS_IO_ERROR: { "domain": "fs", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Ошибка при чтении или записи файла", "uk": "Помилка читання або запису файлу", "en": "Could not read or write the file" }, "note": { "ru": "Проверьте подключение диска и повторите.", "uk": "Перевірте підключення диска й повторіть.", "en": "Check the drive connection and try again." } },
  FS_NOT_FOUND: { "domain": "fs", "class": "not_found", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Файл или папка не найдены", "uk": "Файл або папку не знайдено", "en": "File or folder not found" }, "note": { "ru": "Проверьте, что файл или папка на месте.", "uk": "Перевірте, чи файл або папка на місці.", "en": "Check that the file or folder is still there." } },
  FS_PATH_TOO_LONG: { "domain": "fs", "class": "invalid_input", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project"], "text": { "ru": "Слишком длинный путь к файлу", "uk": "Шлях до файлу задовгий", "en": "The file path is too long" }, "note": { "ru": "Выберите папку с более коротким путём.", "uk": "Виберіть папку з коротшим шляхом.", "en": "Choose a folder with a shorter path." } },
  FS_PERMISSION_DENIED: { "domain": "fs", "class": "permission", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нет доступа к файлу или папке", "uk": "Немає доступу до файлу або папки", "en": "Access to the file or folder was denied" }, "note": { "ru": "Проверьте права доступа.", "uk": "Перевірте права доступу.", "en": "Check the file or folder permissions." } },
  INTERNAL: { "domain": "internal", "class": "internal", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "params": { "command": "command", "surface": "enum:surface" }, "text": { "ru": "Внутренняя ошибка Sclyp", "uk": "Внутрішня помилка Sclyp", "en": "Sclyp hit an internal error" }, "note": { "ru": "Проверьте, выполнилось ли действие, прежде чем повторять. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Перевірте, чи виконалася дія, перш ніж повторювати. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Check whether the action went through before you repeat it. If it happens again, send a report to support." } },
  IPC_COMMAND_MISSING: { "domain": "internal", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "params": { "command": "command" }, "text": { "ru": "Этой команды нет в установленной версии", "uk": "Цієї команди немає у встановленій версії", "en": "This command is missing from the installed version" }, "note": { "ru": "Проверьте версию приложения.", "uk": "Перевірте версію застосунку.", "en": "Check the app version." } },
  NLE_CORE_UNAVAILABLE: { "domain": "internal", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Не удалось запустить проверку проекта", "uk": "Не вдалося запустити перевірку проєкту", "en": "The editor could not run the project check" }, "note": { "ru": "Откройте редактор заново. Если ошибка повторится, отправьте отчёт в поддержку.", "uk": "Відкрийте редактор знову. Якщо помилка повториться, надішліть звіт у підтримку.", "en": "Reopen the editor. If this happens again, send a report to support." } },
  UNKNOWN_METHOD: { "domain": "internal", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["update_app", "new_agent_session"], "text": { "ru": "Эта команда недоступна в вашей версии Sclyp", "uk": "Ця команда недоступна у вашій версії Sclyp", "en": "This command is not available in your version of Sclyp" }, "note": { "ru": "Обновите Sclyp и подключите агента заново.", "uk": "Оновіть Sclyp і підключіть агента знову.", "en": "Update Sclyp and connect the agent again." } },
  ANALYSIS_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось проанализировать файл", "uk": "Не вдалося проаналізувати файл", "en": "The file could not be analysed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  AUDIO_SYNC_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось синхронизировать клипы по звуку", "uk": "Не вдалося синхронізувати кліпи за звуком", "en": "The clips could not be synced by sound" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  CAPTIONS_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось распознать речь", "uk": "Не вдалося розпізнати мовлення", "en": "The speech could not be transcribed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  CAPTION_MODEL_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось загрузить модель субтитров", "uk": "Не вдалося завантажити модель субтитрів", "en": "The caption model could not be downloaded" }, "note": { "ru": "Проверьте интернет и место на диске, затем повторите.", "uk": "Перевірте інтернет і місце на диску, потім повторіть.", "en": "Check your connection and the free disk space, then try again." } },
  CAPTION_MODEL_INVALID: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Модель субтитров повреждена", "uk": "Модель субтитрів пошкоджено", "en": "The caption model is damaged" }, "note": { "ru": "Удалите модель и загрузите её заново.", "uk": "Видаліть модель і завантажте її знову.", "en": "Delete the model and download it again." } },
  COPY_WAITS_FOR_PLAY: { "domain": "jobs", "class": "busy", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Идёт просмотр, копия создаётся медленнее", "uk": "Триває перегляд, копія створюється повільніше", "en": "Playback comes first, so the copy is made more slowly" }, "note": { "ru": "Скорость вернётся через несколько секунд после остановки.", "uk": "Швидкість повернеться за кілька секунд після зупинки.", "en": "It speeds up again a few seconds after playback stops." } },
  DUBBING_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось озвучить текст", "uk": "Не вдалося озвучити текст", "en": "The text could not be voiced" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  DUBBING_RUNTIME_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось установить модуль озвучки", "uk": "Не вдалося встановити модуль озвучення", "en": "The dubbing module could not be installed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  DUB_LICENSE_NOT_ACCEPTED: { "domain": "jobs", "class": "permission", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Условия лицензии модуля ещё не приняты", "uk": "Умови ліцензії модуля ще не прийнято", "en": "The licence of the module is not accepted yet" }, "note": { "ru": "Откройте установку модуля, прочитайте условия и примите их, если согласны.", "uk": "Відкрийте встановлення модуля, прочитайте умови й прийміть їх, якщо згодні.", "en": "Open the installation of the module, read the terms and accept them if you agree." } },
  DUB_SOURCE_CHANGED: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Исходный файл изменился или недоступен", "uk": "Вихідний файл змінився або недоступний", "en": "The source file changed or is not available" }, "note": { "ru": "Выберите его заново и повторите.", "uk": "Виберіть його знову й повторіть.", "en": "Choose it again and retry." } },
  JOB_LOST: { "domain": "jobs", "class": "not_found", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp больше не следит за этой задачей", "uk": "Sclyp більше не стежить за цим завданням", "en": "Sclyp no longer tracks this task" }, "note": { "ru": "Она могла уже закончиться. Проверьте результат, прежде чем запускать её снова.", "uk": "Воно могло вже завершитися. Перевірте результат, перш ніж запускати його знову.", "en": "It may already have finished. Check the result before you start it again." } },
  JOB_WAITS_FOR_MEMORY: { "domain": "jobs", "class": "busy", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Мало свободной памяти, задача ждёт", "uk": "Мало вільної пам’яті, завдання чекає", "en": "Little memory is free, so the task waits" }, "note": { "ru": "Она начнётся сама, когда памяти станет больше. Поможет закрыть лишние программы.", "uk": "Воно почнеться саме, коли пам’яті стане більше. Допоможе закрити зайві програми.", "en": "It starts by itself when more memory is free. Closing other programs helps." } },
  JOB_WAITS_FOR_PREVIOUS: { "domain": "jobs", "class": "busy", "severity": "degraded", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Прежняя обработка этого файла ещё не закончилась, задача ждёт", "uk": "Попередня обробка цього файлу ще не закінчилася, завдання чекає", "en": "The previous work on this file has not ended yet, so the task waits" }, "note": { "ru": "Она начнётся сама. Если прежняя не закончится за две минуты, задача остановится с ошибкой.", "uk": "Воно почнеться саме. Якщо попередня не закінчиться за дві хвилини, завдання зупиниться з помилкою.", "en": "It starts by itself. If the previous work does not end within two minutes, the task stops with an error." } },
  LAYOUT_PREPARATION_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось подготовить картинку для расстановки субтитров", "uk": "Не вдалося підготувати зображення для розміщення субтитрів", "en": "The picture could not be prepared to place the captions" }, "note": { "ru": "Повторите.", "uk": "Повторіть.", "en": "Try again." } },
  MOTION_BROWSER_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось установить браузер графики", "uk": "Не вдалося встановити браузер графіки", "en": "The browser for graphics could not be installed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  MOTION_RENDER_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось отрисовать графику", "uk": "Не вдалося відмалювати графіку", "en": "The graphic could not be rendered" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  POLICY_DETECTORS_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось установить модуль проверки видео", "uk": "Не вдалося встановити модуль перевірки відео", "en": "The video check module could not be installed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  POLICY_LICENSE_NOT_ACCEPTED: { "domain": "jobs", "class": "permission", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Условия лицензии модуля ещё не приняты", "uk": "Умови ліцензії модуля ще не прийнято", "en": "The licence of the module is not accepted yet" }, "note": { "ru": "Откройте установку модуля, прочитайте условия и примите их, если согласны.", "uk": "Відкрийте встановлення модуля, прочитайте умови й прийміть їх, якщо згодні.", "en": "Open the installation of the module, read the terms and accept them if you agree." } },
  POLICY_SCAN_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось проверить видео", "uk": "Не вдалося перевірити відео", "en": "The video could not be checked" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  POLICY_SOURCE_CHANGED: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Исходный файл изменился или недоступен", "uk": "Вихідний файл змінився або недоступний", "en": "The source file changed or is not available" }, "note": { "ru": "Выберите его заново и повторите.", "uk": "Виберіть його знову й повторіть.", "en": "Choose it again and retry." } },
  PROXY_CACHE_BUDGET: { "domain": "jobs", "class": "disk_full", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["rebuild_proxy"], "params": { "availableBytes": "count", "fileLimit": "count", "files": "count", "requiredBytes": "count" }, "text": { "ru": "Кэш лёгких копий проекта заполнен", "uk": "Кеш легких копій проєкту заповнено", "en": "The project cache for light copies is full" }, "note": { "ru": "Дождитесь других копий или уберите лишние файлы из проекта.", "uk": "Дочекайтеся інших копій або приберіть зайві файли з проєкту.", "en": "Wait for the other copies or remove unused files from the project." } },
  PROXY_DISK_SPACE: { "domain": "jobs", "class": "disk_full", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk", "rebuild_proxy"], "params": { "availableBytes": "count", "requiredBytes": "count" }, "text": { "ru": "Для лёгкой копии видео не хватает места на диске", "uk": "Для легкої копії відео бракує місця на диску", "en": "There is not enough disk space for a light copy of the video" }, "note": { "ru": "Освободите место. Монтаж работает и без неё, но медленнее.", "uk": "Звільніть місце. Монтаж працює й без неї, але повільніше.", "en": "Free some space. Editing works without it, only slower." } },
  PROXY_TOO_LARGE: { "domain": "jobs", "class": "disk_full", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "params": { "budgetBytes": "count", "estimatedBytes": "count" }, "text": { "ru": "Лёгкая копия этого видео не помещается в кэш проекта", "uk": "Легка копія цього відео не вміщується в кеш проєкту", "en": "The light copy of this video does not fit the project cache" }, "note": { "ru": "Монтаж работает с исходным файлом, но медленнее.", "uk": "Монтаж працює з вихідним файлом, але повільніше.", "en": "Editing works with the original file, only slower." } },
  REELS_JOB_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось закончить задачу", "uk": "Не вдалося завершити завдання", "en": "The task could not be finished" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  SEPARATION_ARCHIVE_UNSAFE: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Архив модуля выделения голоса отклонён", "uk": "Архів модуля виділення голосу відхилено", "en": "The archive of the voice separation module was rejected" }, "note": { "ru": "Отправьте отчёт в поддержку.", "uk": "Надішліть звіт у підтримку.", "en": "Send a report to support." } },
  SEPARATION_CATALOG_INVALID: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Описание модуля выделения голоса повреждено", "uk": "Опис модуля виділення голосу пошкоджено", "en": "The description of the voice separation module is damaged" }, "note": { "ru": "Обновите Sclyp или отправьте отчёт в поддержку.", "uk": "Оновіть Sclyp або надішліть звіт у підтримку.", "en": "Update Sclyp or send a report to support." } },
  SEPARATION_CATALOG_MISMATCH: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Модуль выделения голоса относится к другой версии", "uk": "Модуль виділення голосу належить до іншої версії", "en": "The voice separation module belongs to another version" }, "note": { "ru": "Откройте установку модуля заново.", "uk": "Відкрийте встановлення модуля знову.", "en": "Open the installation of the module again." } },
  SEPARATION_CUDA_UNAVAILABLE: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Для выделения голоса нужна видеокарта NVIDIA", "uk": "Для виділення голосу потрібна відеокарта NVIDIA", "en": "Voice separation needs an NVIDIA graphics card" }, "note": { "ru": "Проверьте видеокарту и её драйвер.", "uk": "Перевірте відеокарту та її драйвер.", "en": "Check the graphics card and its driver." } },
  SEPARATION_DEVICE_UNAVAILABLE: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Видеокарта недоступна для выделения голоса", "uk": "Відеокарта недоступна для виділення голосу", "en": "The graphics card is not available for voice separation" }, "note": { "ru": "Обновите драйвер видеокарты и перезапустите Sclyp.", "uk": "Оновіть драйвер відеокарти й перезапустіть Sclyp.", "en": "Update the graphics driver and restart Sclyp." } },
  SEPARATION_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось отделить голос от музыки", "uk": "Не вдалося відокремити голос від музики", "en": "The voice could not be separated from the music" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  SEPARATION_LICENSE_DECLINED: { "domain": "jobs", "class": "cancelled", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Вы не приняли условия лицензии модуля", "uk": "Ви не прийняли умови ліцензії модуля", "en": "You did not accept the licence of the module" }, "note": { "ru": "Модуль не установлен. Условия можно открыть снова.", "uk": "Модуль не встановлено. Умови можна відкрити знову.", "en": "The module is not installed. You can open the terms again." } },
  SEPARATION_LICENSE_NOT_ACCEPTED: { "domain": "jobs", "class": "permission", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Условия лицензии модуля ещё не приняты", "uk": "Умови ліцензії модуля ще не прийнято", "en": "The licence of the module is not accepted yet" }, "note": { "ru": "Прочитайте условия и примите их, если согласны.", "uk": "Прочитайте умови й прийміть їх, якщо згодні.", "en": "Read the terms and accept them if you agree." } },
  SEPARATION_LICENSE_OPEN_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось открыть страницу лицензии", "uk": "Не вдалося відкрити сторінку ліцензії", "en": "The licence page could not be opened" }, "note": { "ru": "Проверьте браузер и повторите.", "uk": "Перевірте браузер і повторіть.", "en": "Check your browser and try again." } },
  SEPARATION_LICENSE_STALE: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Условия лицензии модуля изменились", "uk": "Умови ліцензії модуля змінилися", "en": "The licence of the module has changed" }, "note": { "ru": "Откройте и прочитайте их ещё раз.", "uk": "Відкрийте й прочитайте їх ще раз.", "en": "Open and read it again." } },
  SEPARATION_LICENSE_URL_FORBIDDEN: { "domain": "jobs", "class": "internal", "severity": "refused", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Эту страницу лицензии нельзя открыть", "uk": "Цю сторінку ліцензії не можна відкрити", "en": "This licence page cannot be opened" }, "note": { "ru": "Откройте установку модуля заново.", "uk": "Відкрийте встановлення модуля знову.", "en": "Open the installation of the module again." } },
  SEPARATION_LICENSE_WINDOW_FORBIDDEN: { "domain": "jobs", "class": "internal", "severity": "refused", "scope": "job", "evidence": "engine", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Лицензию можно принять только в окне редактора", "uk": "Ліцензію можна прийняти лише у вікні редактора", "en": "The licence can only be accepted in the editor window" }, "note": { "ru": "Откройте установку модуля в редакторе.", "uk": "Відкрийте встановлення модуля в редакторі.", "en": "Open the installation of the module in the editor." } },
  SEPARATION_RUNTIME_BUSY: { "domain": "jobs", "class": "busy", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Модуль выделения голоса занят", "uk": "Модуль виділення голосу зайнятий", "en": "The voice separation module is busy" }, "note": { "ru": "Дождитесь конца текущей задачи и повторите.", "uk": "Дочекайтеся кінця поточного завдання й повторіть.", "en": "Wait for the current task to finish and try again." } },
  SEPARATION_RUNTIME_CHECKSUM: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Скачанный модуль выделения голоса повреждён", "uk": "Завантажений модуль виділення голосу пошкоджено", "en": "The downloaded voice separation module is damaged" }, "note": { "ru": "Повторите установку, файл скачается заново.", "uk": "Повторіть встановлення, файл завантажиться знову.", "en": "Install it again; the file will be downloaded anew." } },
  SEPARATION_RUNTIME_CONFLICT: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Модуль выделения голоса повреждён", "uk": "Модуль виділення голосу пошкоджено", "en": "The voice separation module is damaged" }, "note": { "ru": "Удалите модуль в окне восстановления и установите заново.", "uk": "Видаліть модуль у вікні відновлення й установіть знову.", "en": "Remove the module in the repair dialog and install it again." } },
  SEPARATION_RUNTIME_DOWNLOAD: { "domain": "jobs", "class": "offline", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось скачать модуль выделения голоса", "uk": "Не вдалося завантажити модуль виділення голосу", "en": "The voice separation module could not be downloaded" }, "note": { "ru": "Проверьте интернет и повторите установку.", "uk": "Перевірте інтернет і повторіть встановлення.", "en": "Check your connection and install it again." } },
  SEPARATION_RUNTIME_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось установить модуль выделения голоса", "uk": "Не вдалося встановити модуль виділення голосу", "en": "The voice separation module could not be installed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  SEPARATION_RUNTIME_FREE_SPACE: { "domain": "jobs", "class": "disk_full", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk", "retry"], "params": { "availableBytes": "count", "requiredBytes": "count" }, "text": { "ru": "Для модуля выделения голоса не хватает места на диске", "uk": "Для модуля виділення голосу бракує місця на диску", "en": "There is not enough disk space for the voice separation module" }, "note": { "ru": "Освободите место и повторите установку.", "uk": "Звільніть місце й повторіть встановлення.", "en": "Free some space and install it again." } },
  SEPARATION_RUNTIME_FREE_SPACE_UNKNOWN: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось проверить свободное место на диске", "uk": "Не вдалося перевірити вільне місце на диску", "en": "The free disk space could not be checked" }, "note": { "ru": "Проверьте, что диск доступен, и повторите.", "uk": "Перевірте, що диск доступний, і повторіть.", "en": "Check that the disk is available and try again." } },
  SEPARATION_RUNTIME_INSTALL: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось установить модуль выделения голоса", "uk": "Не вдалося встановити модуль виділення голосу", "en": "The voice separation module could not be installed" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  SEPARATION_RUNTIME_READY: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Модуль выделения голоса уже установлен", "uk": "Модуль виділення голосу вже встановлено", "en": "The voice separation module is already installed" }, "note": { "ru": "Им можно пользоваться.", "uk": "Ним можна користуватися.", "en": "You can use it." } },
  SEPARATION_RUNTIME_UNSUPPORTED: { "domain": "jobs", "class": "unsupported", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выделение голоса не работает на этом компьютере", "uk": "Виділення голосу не працює на цьому комп’ютері", "en": "Voice separation does not work on this computer" }, "note": { "ru": "Нужна поддерживаемая видеокарта NVIDIA.", "uk": "Потрібна підтримувана відеокарта NVIDIA.", "en": "A supported NVIDIA graphics card is needed." } },
  SEPARATION_SOURCE_CHANGED: { "domain": "jobs", "class": "conflict", "severity": "refused", "scope": "job", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Исходный файл изменился или недоступен", "uk": "Вихідний файл змінився або недоступний", "en": "The source file changed or is not available" }, "note": { "ru": "Выберите его заново и повторите.", "uk": "Виберіть його знову й повторіть.", "en": "Choose it again and retry." } },
  SPEECH_GPU_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Видеокарта не смогла распознать речь", "uk": "Відеокарта не змогла розпізнати мовлення", "en": "The graphics card could not transcribe the speech" }, "note": { "ru": "Повторите, выбрав обработку только на процессоре.", "uk": "Повторіть, вибравши обробку лише на процесорі.", "en": "Try again with processing on the CPU only." } },
  SPEECH_GPU_OUT_OF_MEMORY: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Для распознавания не хватило памяти видеокарты", "uk": "Для розпізнавання забракло пам’яті відеокарти", "en": "The graphics card ran out of memory for the transcription" }, "note": { "ru": "Выберите обработку на процессоре или модель поменьше.", "uk": "Виберіть обробку на процесорі або меншу модель.", "en": "Choose processing on the CPU or a smaller model." } },
  SPEECH_PARTIAL: { "domain": "jobs", "class": "degraded", "severity": "degraded", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "done", "actions": [], "params": { "missingSeconds": "count", "sections": "count", "totalSeconds": "count" }, "text": { "ru": "Часть речи не удалось распознать", "uk": "Частину мовлення не вдалося розпізнати", "en": "A part of the speech could not be transcribed" }, "note": { "ru": "Остальные субтитры готовы. Распознайте пропуски ещё раз.", "uk": "Решта субтитрів готова. Розпізнайте пропуски ще раз.", "en": "The other captions are ready. Transcribe the gaps again." } },
  SPEECH_RUNTIME_INVALID: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Компоненты распознавания речи повреждены", "uk": "Компоненти розпізнавання мовлення пошкоджено", "en": "The speech recognition components are damaged" }, "note": { "ru": "Установите Sclyp заново поверх этой версии.", "uk": "Установіть Sclyp заново поверх цієї версії.", "en": "Install Sclyp again over this version." } },
  SPEECH_WORKER_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Распознавание речи остановилось с ошибкой", "uk": "Розпізнавання мовлення зупинилося з помилкою", "en": "The transcription stopped with an error" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  SPEECH_WORKER_TIMEOUT: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Распознавание речи не ответило вовремя", "uk": "Розпізнавання мовлення не відповіло вчасно", "en": "The transcription did not respond in time" }, "note": { "ru": "Закройте тяжёлые программы и повторите.", "uk": "Закрийте важкі програми й повторіть.", "en": "Close heavy programs and try again." } },
  TRACKING_MODEL_FAILED: { "domain": "jobs", "class": "internal", "severity": "failed", "scope": "job", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Не удалось загрузить модель отслеживания", "uk": "Не вдалося завантажити модель відстеження", "en": "The tracking model could not be downloaded" }, "note": { "ru": "Повторите. Если ошибка вернётся, отправьте отчёт в поддержку.", "uk": "Повторіть. Якщо помилка повернеться, надішліть звіт у підтримку.", "en": "Try again. If it happens again, send a report to support." } },
  ASSET_OFFLINE: { "domain": "media", "class": "not_found", "severity": "degraded", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "params": { "reason": "enum:assetOfflineReason" }, "text": { "ru": "Исходный файл недоступен", "uk": "Вихідний файл недоступний", "en": "The source file is unavailable" }, "note": { "ru": "Верните файл на место или выберите его в медиатеке.", "uk": "Поверніть файл на місце або виберіть його в медіатеці.", "en": "Put the file back or locate it in the media bin." } },
  MEDIA_DECODE_FAILED: { "domain": "media", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Не удалось прочитать один файл", "uk": "Не вдалося прочитати один файл", "en": "One media file could not be read" }, "note": { "ru": "Остальное работает. Замените этот файл.", "uk": "Решта працює. Замініть цей файл.", "en": "Everything else works. Replace that file." } },
  MEDIA_GRANT_BUSY: { "domain": "media", "class": "busy", "severity": "refused", "scope": "asset", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 2e3, "outcome": "not_done", "actions": [], "text": { "ru": "Sclyp ещё проверяет доступ к файлам", "uk": "Sclyp ще перевіряє доступ до файлів", "en": "Sclyp is still checking access to the files" }, "note": { "ru": "Подождите несколько секунд и повторите.", "uk": "Зачекайте кілька секунд і повторіть.", "en": "Wait a few seconds and try again." } },
  MEDIA_GRANT_CAPACITY: { "domain": "media", "class": "internal", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Список файлов, открытых для Sclyp, переполнен", "uk": "Список файлів, відкритих для Sclyp, переповнений", "en": "The list of files Sclyp may open is full" }, "note": { "ru": "Сохраните проект и перезапустите Sclyp: при запуске он убирает из списка файлы, которых больше нет. Если не помогло, отправьте отчёт.", "uk": "Збережіть проєкт і перезапустіть Sclyp: під час запуску він прибирає зі списку файли, яких більше немає. Якщо не допомогло, надішліть звіт.", "en": "Save the project and restart Sclyp: at the start it takes files that no longer exist off the list. If that does not help, send a report." } },
  MEDIA_GRANT_CHANGED: { "domain": "media", "class": "conflict", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "params": { "file": "name" }, "text": { "ru": "Файл изменился после импорта", "uk": "Файл змінився після імпорту", "en": "The file has changed since it was imported" }, "note": { "ru": "Укажите его заново.", "uk": "Вкажіть його знову.", "en": "Choose it again." } },
  MEDIA_GRANT_CONTENT_CHANGED: { "domain": "media", "class": "conflict", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "params": { "file": "name" }, "text": { "ru": "Файл изменился после импорта", "uk": "Файл змінився після імпорту", "en": "The file has changed since it was imported" }, "note": { "ru": "Укажите его заново.", "uk": "Вкажіть його знову.", "en": "Choose it again." } },
  MEDIA_RELINK_CONTENT_MISMATCH: { "domain": "media", "class": "invalid_input", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Это другой файл, а не тот, что был в проекте", "uk": "Це інший файл, а не той, що був у проєкті", "en": "This is a different file from the one in the project" }, "note": { "ru": "Выберите исходный файл.", "uk": "Виберіть вихідний файл.", "en": "Choose the original file." } },
  MEDIA_RELINK_CONTENT_UNREADABLE: { "domain": "media", "class": "not_found", "severity": "failed", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Не удалось прочитать выбранный файл", "uk": "Не вдалося прочитати вибраний файл", "en": "Could not read the chosen file" }, "note": { "ru": "Проверьте, что он открывается, и выберите снова.", "uk": "Перевірте, що він відкривається, і виберіть знову.", "en": "Check that it opens and choose it again." } },
  MEDIA_RELINK_FINGERPRINT_MISMATCH: { "domain": "media", "class": "invalid_input", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Размер или начало файла отличается", "uk": "Розмір або початок файлу відрізняється", "en": "The file size or the beginning of the file differs" }, "note": { "ru": "Выберите исходный файл.", "uk": "Виберіть вихідний файл.", "en": "Choose the original file." } },
  MEDIA_RELINK_OFFLINE: { "domain": "media", "class": "not_found", "severity": "failed", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Выбранный файл недоступен", "uk": "Вибраний файл недоступний", "en": "The chosen file is offline" }, "note": { "ru": "Проверьте, что он открывается, и выберите снова.", "uk": "Перевірте, що він відкривається, і виберіть знову.", "en": "Check that it opens and choose it again." } },
  MEDIA_SOURCE_CHANGED: { "domain": "media", "class": "conflict", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Исходный файл изменился", "uk": "Вихідний файл змінився", "en": "The source file has changed" }, "note": { "ru": "Проверьте, что в проекте выбран нужный файл, и повторите действие.", "uk": "Перевірте, чи в проєкті вибрано потрібний файл, і повторіть дію.", "en": "Check that the project uses the intended file and try again." } },
  RECENT_MEDIA_LIMIT: { "domain": "media", "class": "degraded", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось загрузить миниатюры недавних файлов", "uk": "Не вдалося завантажити мініатюри нещодавніх файлів", "en": "Could not load recent file thumbnails" }, "note": { "ru": "Подождите, пока загрузятся остальные миниатюры, и снова откройте «Недавние».", "uk": "Зачекайте, доки завантажаться інші мініатюри, і знову відкрийте «Останні».", "en": "Wait for the other thumbnails to load, then reopen Recent." } },
  CORE_TRAP: { "domain": "plan", "class": "internal", "severity": "refused", "scope": "project", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "params": { "commandIndex": "count", "stage": "enum:coreStage" }, "text": { "ru": "Редактор не смог применить правку", "uk": "Редактор не зміг застосувати зміну", "en": "The editor could not apply this edit" }, "note": { "ru": "Проект не изменился. Попробуйте другую правку.", "uk": "Проєкт не змінився. Спробуйте іншу зміну.", "en": "The project is unchanged. Try another edit." } },
  PLAN_ASSET_OFFLINE: { "domain": "plan", "class": "not_found", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["relink", "show_clip"], "params": { "assetId": "id:asset" }, "text": { "ru": "Файл этого клипа не найден", "uk": "Файл цього кліпу не знайдено", "en": "The file of this clip is missing" }, "note": { "ru": "Клип не виден, остальное работает. Укажите файл заново.", "uk": "Кліп не видно, решта працює. Вкажіть файл заново.", "en": "The clip is not shown, everything else works. Choose the file again." } },
  PLAN_COMPOSITION_INVALID: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit"], "text": { "ru": "Общее движение клипов не работает", "uk": "Спільний рух кліпів не працює", "en": "The shared motion of these clips does not work" }, "note": { "ru": "Клипы показаны как обычные слои. Настройте композицию заново.", "uk": "Кліпи показано як звичайні шари. Налаштуйте композицію заново.", "en": "The clips are shown as plain layers. Set the composition up again." } },
  PLAN_CORE_LOST: { "domain": "plan", "class": "internal", "severity": "failed", "scope": "project", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "send_report"], "text": { "ru": "Редактор не смог обновить просмотр", "uk": "Редактор не зміг оновити перегляд", "en": "The editor could not refresh the preview" }, "note": { "ru": "Последние правки могут быть не видны. Повторите попытку.", "uk": "Останні зміни можуть бути не видні. Спробуйте ще раз.", "en": "The preview may be missing recent edits. Retry the preview." } },
  PLAN_EFFECT_UNKNOWN: { "domain": "plan", "class": "unsupported", "severity": "degraded", "scope": "effect", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["update_app", "disable_effect"], "params": { "kind": "id:effect" }, "text": { "ru": "Этот эффект не знаком вашей версии", "uk": "Цей ефект не знайомий вашій версії", "en": "Your version does not know this effect" }, "note": { "ru": "Обновите Sclyp или отключите эффект. До этого клип скрыт: эффект может что-то закрывать.", "uk": "Оновіть Sclyp або вимкніть ефект. До того кліп приховано: ефект може щось закривати.", "en": "Update Sclyp or switch the effect off. Until then the clip is hidden: the effect may cover something." } },
  PLAN_ENTITY_INVALID: { "domain": "plan", "class": "invalid_input", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit", "disable_effect"], "text": { "ru": "Часть проекта повреждена и не показана", "uk": "Частину проєкту пошкоджено, її не показано", "en": "A part of the project is damaged and not shown" }, "note": { "ru": "Остальное работает. Посмотрите этот клип.", "uk": "Решта працює. Перегляньте цей кліп.", "en": "Everything else works. Look at that clip." } },
  PLAN_ENVELOPE_DAMAGED: { "domain": "plan", "class": "internal", "severity": "failed", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "not_done", "actions": ["recover_preview", "send_report"], "params": { "slot": "count", "table": "enum:envelopeTable" }, "text": { "ru": "Не удалось прочитать план кадра", "uk": "Не вдалося прочитати план кадру", "en": "The plan of a frame could not be read" }, "note": { "ru": "Показан прошлый кадр. Перезапустите просмотр.", "uk": "Показано попередній кадр. Перезапустіть перегляд.", "en": "The previous frame stays. Restart the preview." } },
  PLAN_ENVELOPE_VERSION: { "domain": "plan", "class": "internal", "severity": "failed", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "params": { "expected": "count", "found": "count" }, "text": { "ru": "Части Sclyp разных версий", "uk": "Частини Sclyp різних версій", "en": "Parts of Sclyp have different versions" }, "note": { "ru": "Перезапустите Sclyp, чтобы обновление завершилось.", "uk": "Перезапустіть Sclyp, щоб оновлення завершилося.", "en": "Restart Sclyp so that the update can finish." } },
  PLAN_INTERNAL: { "domain": "plan", "class": "internal", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "revert_edit", "send_report"], "text": { "ru": "Клип вызвал внутреннюю ошибку и не показан", "uk": "Кліп спричинив внутрішню помилку і не показаний", "en": "A clip caused an internal error and is not shown" }, "note": { "ru": "Остальное работает. Отмените последнюю правку этого клипа.", "uk": "Решта працює. Скасуйте останню правку цього кліпу.", "en": "Everything else works. Undo the last edit of that clip." } },
  PLAN_LAYER_NONFINITE: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit"], "text": { "ru": "Клип нельзя разместить в кадре", "uk": "Кліп неможливо розмістити в кадрі", "en": "The clip cannot be placed in the frame" }, "note": { "ru": "Его размер или положение не имеет смысла. Сбросьте их.", "uk": "Його розмір або положення не має сенсу. Скиньте їх.", "en": "Its size or position makes no sense. Reset them." } },
  PLAN_LAYOUT_MISMATCH: { "domain": "plan", "class": "internal", "severity": "failed", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Картинка и план кадра разных версий", "uk": "Картинка і план кадру різних версій", "en": "The picture engine and the plan have different versions" }, "note": { "ru": "Перезапустите Sclyp, чтобы обновление завершилось.", "uk": "Перезапустіть Sclyp, щоб оновлення завершилося.", "en": "Restart Sclyp so that the update can finish." } },
  PLAN_PARAM_NOT_FINITE: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "effect", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["disable_effect", "revert_edit", "show_clip"], "params": { "parameter": "name" }, "agentPath": true, "text": { "ru": "У эффекта неверное значение", "uk": "В ефекті хибне значення", "en": "An effect has a wrong value" }, "note": { "ru": "Пропущено само значение или весь эффект. Сбросьте его настройки.", "uk": "Пропущено саме значення або весь ефект. Скиньте його налаштування.", "en": "It is skipped: the value alone or the whole effect. Reset its settings." } },
  PLAN_PASS_UNAVAILABLE: { "domain": "plan", "class": "internal", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "revert_edit", "send_report"], "text": { "ru": "Нет программы для отрисовки клипа", "uk": "Немає програми для відтворення кліпу", "en": "No shader can draw this clip" }, "note": { "ru": "Остальное работает. Отмените последнюю правку этого клипа.", "uk": "Решта працює. Скасуйте останню правку цього кліпу.", "en": "Everything else works. Undo the last edit of that clip." } },
  PLAN_PRIVACY_CLOSED: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "effect", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit"], "params": { "parameter": "name" }, "agentPath": true, "text": { "ru": "Размытие не сработало: область закрыта полностью", "uk": "Розмиття не спрацювало: область закрито повністю", "en": "A blur did not work, so its area is fully covered" }, "note": { "ru": "Под закрытием ничего не видно. Настройте эффект заново.", "uk": "Під закриттям нічого не видно. Налаштуйте ефект заново.", "en": "Nothing under it can be seen. Set the effect up again." } },
  PLAN_PRIVACY_UNRESOLVED: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "effect", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit"], "text": { "ru": "Клип скрыт: непонятно, что в нём закрыто", "uk": "Кліп приховано: незрозуміло, що в ньому закрито", "en": "The clip is hidden: what it covers is unclear" }, "note": { "ru": "Проверьте обрезку, прозрачность, закрытые области и звук или отмените последнюю правку.", "uk": "Перевірте обрізку, прозорість, закриті ділянки та звук або скасуйте останню зміну.", "en": "Check its crop, opacity, covered areas and sound, or undo the last edit." } },
  PLAN_TARGET_LIMIT: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Кадр не помещается в видеопамять", "uk": "Кадр не вміщується у відеопам’ять", "en": "The frame exceeds the render target budget" }, "note": { "ru": "Уменьшите размер кадра или число эффектов.", "uk": "Зменште розмір кадру або кількість ефектів.", "en": "Reduce the frame size or the number of effects." } },
  PLAN_TARGET_PRECISION: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Видеокарта рисует эффекты с меньшей точностью", "uk": "Відеокарта малює ефекти з меншою точністю", "en": "The graphics card draws effects less exactly" }, "note": { "ru": "На плавных тенях и краях могут быть полосы. Обновите драйвер.", "uk": "На плавних тінях і краях можуть бути смуги. Оновіть драйвер.", "en": "Soft shadows and edges may show bands. Update the driver." } },
  TEXT_FONT_FALLBACK: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip"], "text": { "ru": "Текст показан другим шрифтом", "uk": "Текст показано іншим шрифтом", "en": "A text is shown in another font" }, "note": { "ru": "Его шрифт не загрузился. Выберите другой или повторите.", "uk": "Його шрифт не завантажився. Виберіть інший або повторіть.", "en": "Its font did not load. Choose another one or try again." } },
  TEXT_RASTER_FAILED: { "domain": "plan", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip"], "text": { "ru": "Текст не удалось нарисовать", "uk": "Текст не вдалося намалювати", "en": "A text could not be drawn" }, "note": { "ru": "Остальное работает. Измените текст или его стиль.", "uk": "Решта працює. Змініть текст або його стиль.", "en": "Everything else works. Change the text or its style." } },
  TEXT_RASTER_PENDING: { "domain": "plan", "class": "busy", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Текст ещё обновляется", "uk": "Текст ще оновлюється", "en": "A text is still being updated" }, "note": { "ru": "Пока виден прежний вариант. Обычно новый появляется через мгновение.", "uk": "Поки видно попередній варіант. Зазвичай новий з’являється за мить.", "en": "The previous look stays for now. The new one usually follows a moment later." } },
  COMPUTER_MEMORY_LOW: { "domain": "preview", "class": "busy", "severity": "refused", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Для кадра не хватает памяти компьютера", "uk": "Для кадру бракує пам’яті комп’ютера", "en": "Not enough free memory for the frame" }, "note": { "ru": "Закройте другие программы и повторите захват кадра.", "uk": "Закрийте інші програми й повторіть захоплення кадру.", "en": "Close other programs and try capturing the frame again." } },
  COMPUTER_MEMORY_SHORT: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Компьютеру не хватает памяти", "uk": "Комп’ютеру бракує пам’яті", "en": "Your computer is low on memory" }, "note": { "ru": "Закройте другие программы. Sclyp может снизить качество предпросмотра, а картинка — появляться с задержкой.", "uk": "Закрийте інші програми. Sclyp може знизити якість попереднього перегляду, а картинка — з’являтися із затримкою.", "en": "Close other programs. Sclyp may lower the preview quality, and the picture may come late." } },
  CONSUMER_FAULT: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "params": { "part": "name" }, "text": { "ru": "Не удалось завершить одну из задач просмотра", "uk": "Не вдалося завершити одне із завдань перегляду", "en": "The editor could not finish a playback task" }, "note": { "ru": "Если ошибка повторится, отправьте отчёт.", "uk": "Якщо помилка повториться, надішліть звіт.", "en": "If this happens again, send a report." } },
  DECODE_BUDGET: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Снижено качество предпросмотра видео", "uk": "Знижено якість попереднього перегляду відео", "en": "Video preview quality reduced" }, "note": { "ru": "Некоторые слои обновляются реже или используют облегчённые копии. На экспорт это не влияет.", "uk": "Деякі шари оновлюються рідше або використовують полегшені копії. Експорт не змінюється.", "en": "Some layers update less often or use preview copies. Export is unaffected." } },
  GPU_FALLBACK: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["recover_preview", "send_report"], "params": { "restartNeeded": "count", "retryAtMs": "count", "rung": "enum:previewRung" }, "text": { "ru": "Предпросмотр ограничен", "uk": "Перегляд обмежено", "en": "Preview is limited" }, "note": { "ru": "Можно продолжить монтаж, сохранить и экспортировать проект.", "uk": "Можна продовжити монтаж, зберегти й експортувати проєкт.", "en": "You can keep editing, save and export the project." } },
  HOLD_EXPIRED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "params": { "operation": "name" }, "text": { "ru": "Истекло время ожидания перед возобновлением просмотра", "uk": "Час очікування на відновлення перегляду вичерпано", "en": "The editor timed out waiting to resume playback" }, "note": { "ru": "Если просмотр не возобновился, нажмите кнопку воспроизведения.", "uk": "Якщо перегляд не відновився, натисніть кнопку відтворення.", "en": "If playback did not resume, press Play." } },
  LAYER_PRIVACY_CLOSED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "no", "outcome": "done", "actions": ["show_clip"], "text": { "ru": "Часть кадра закрыта в предпросмотре", "uk": "Частину кадру закрито в попередньому перегляді", "en": "Part of the preview is hidden" }, "note": { "ru": "Для маски или размытия не хватило данных. Sclyp скрыл изображение до восстановления защиты.", "uk": "Для маски або розмиття забракло даних. Sclyp приховав зображення до відновлення захисту.", "en": "The mask or blur is missing an input. Sclyp hides the picture until the protection works again." } },
  LAYER_STALE: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": ["show_clip"], "text": { "ru": "Один слой показывает прошлый кадр", "uk": "Один шар показує попередній кадр", "en": "One layer shows an older frame" }, "note": { "ru": "Остальное идёт дальше, а Sclyp пытается вернуть слой. На экспорт это не влияет.", "uk": "Решта йде далі, а Sclyp намагається повернути шар. На експорт це не впливає.", "en": "Everything else goes on while Sclyp tries to bring the layer back. The export is not affected." } },
  LAYER_UNAVAILABLE: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip", "rebuild_proxy"], "text": { "ru": "Один слой не удалось показать", "uk": "Один шар не вдалося показати", "en": "One layer could not be shown" }, "note": { "ru": "Остальное работает. Посмотрите этот клип.", "uk": "Решта працює. Перегляньте цей кліп.", "en": "Everything else works. Look at that clip." } },
  MATTE_LATE: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Маска запаздывает", "uk": "Маска запізнюється", "en": "The mask is late" }, "note": { "ru": "Клип скрыт, пока маска не догонит картинку. На экспорт это не влияет.", "uk": "Кліп приховано, доки маска не наздожене картинку. На експорт це не впливає.", "en": "The clip is hidden until its mask catches up with the picture. The export is not affected." } },
  MATTE_PENDING: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Маска ещё открывается", "uk": "Маска ще відкривається", "en": "The mask is still opening" }, "note": { "ru": "Клип появится, как только маска будет готова. На экспорт это не влияет.", "uk": "Кліп з’явиться, щойно маска буде готова. На експорт це не впливає.", "en": "The clip appears as soon as its mask is ready. The export is not affected." } },
  PICTURE_LATE: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Картинка запаздывает", "uk": "Картинка запізнюється", "en": "The picture is late" }, "note": { "ru": "Видео продолжает играть. Если картинка не догонит, уменьшите качество предпросмотра.", "uk": "Відео грає далі. Якщо картинка не наздожене, зменште якість попереднього перегляду.", "en": "Playback goes on. If the picture does not catch up, lower the preview quality." } },
  PLAY_NOTHING_TO_PRESENT: { "domain": "preview", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Здесь нечего проигрывать", "uk": "Тут нема чого відтворювати", "en": "There is nothing to play here" }, "note": { "ru": "Добавьте клип на таймлайн.", "uk": "Додайте кліп на таймлайн.", "en": "Add a clip to the timeline." } },
  PLAY_SLOW: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "params": { "fps": "count", "sequenceFps": "count" }, "text": { "ru": "Просмотр идёт медленно", "uk": "Перегляд іде повільно", "en": "Playback is slow" }, "note": { "ru": "Ничего не пропало, экспорт не пострадает. Уменьшите качество предпросмотра или упростите названные клипы.", "uk": "Нічого не зникло, експорт не постраждає. Зменште якість попереднього перегляду або спростіть названі кліпи.", "en": "Nothing is missing, and the export is not affected. Lower the preview quality or simplify the clips named here." } },
  PLAY_SUPERSEDED: { "domain": "preview", "class": "cancelled", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Запуск отменён новой командой", "uk": "Запуск скасовано новою командою", "en": "A newer command replaced this Play" }, "note": { "ru": "Ничего делать не нужно: выполняется последняя команда.", "uk": "Нічого робити не потрібно: виконується остання команда.", "en": "There is nothing to do: the latest command is running." } },
  PORT_BLOCKED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "reload_editor", "send_report"], "params": { "ms": "count" }, "text": { "ru": "Один клип тормозит редактор", "uk": "Один кліп гальмує редактор", "en": "One clip slows the editor down" }, "note": { "ru": "Просмотр идёт без него, экспорт попробует его снова. Упростите клип или повторите.", "uk": "Перегляд іде без нього, експорт спробує його знову. Спростіть кліп або повторіть.", "en": "The preview goes on without it; an export tries it again. Simplify the clip or retry." } },
  PREVIEW_AUDIO_OFFLINE: { "domain": "preview", "class": "offline", "severity": "refused", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Источник звука недоступен", "uk": "Джерело звуку недоступне", "en": "Audio source unavailable" }, "note": { "ru": "Подключите диск с исходным файлом или выберите файл заново.", "uk": "Підключіть диск із вихідним файлом або виберіть файл знову.", "en": "Reconnect the drive or choose the source file again." } },
  PREVIEW_COPY_PREPARING: { "domain": "preview", "class": "busy", "severity": "refused", "scope": "asset", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 5e3, "outcome": "not_done", "actions": [], "params": { "assetId": "id:asset", "jobId": "id:job", "percent": "count" }, "text": { "ru": "Облегчённая копия видео ещё готовится", "uk": "Полегшена копія відео ще готується", "en": "The preview copy of a video is still being prepared" }, "note": { "ru": "Подождите, пока она будет готова, и повторите.", "uk": "Зачекайте, доки вона буде готова, і повторіть.", "en": "Wait until it is ready, then try again." } },
  PREVIEW_COPY_STOPPED: { "domain": "preview", "class": "permission", "severity": "refused", "scope": "clip", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["show_clip"], "text": { "ru": "Копию для просмотра остановил человек", "uk": "Копію для перегляду зупинила людина", "en": "A person stopped this preview copy" }, "note": { "ru": "Агент её заново не создаёт. Если копия снова нужна, откройте «Задачи» и запустите её там.", "uk": "Агент її знову не створює. Якщо копія знову потрібна, відкрийте «Завдання» і запустіть її там.", "en": "An agent does not make it again. If you want it after all, open Tasks and start it there." } },
  PREVIEW_DEVICE_LOST: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["recover_preview", "send_report"], "params": { "losses": "count" }, "text": { "ru": "Видеокарта сбросила предпросмотр", "uk": "Відеокарта скинула перегляд", "en": "The graphics card reset the preview" }, "note": { "ru": "Sclyp восстановит картинку сам. Проект и звук целы.", "uk": "Sclyp сам відновить картинку. Проєкт і звук цілі.", "en": "Sclyp will restore the picture by itself. The project and the sound are safe." } },
  PREVIEW_DEVICE_RESTORING: { "domain": "preview", "class": "busy", "severity": "refused", "scope": "subsystem", "evidence": "environment", "retry": "after_ms", "retryAfterMs": 1e3, "outcome": "not_done", "actions": [], "text": { "ru": "Предпросмотр восстанавливается", "uk": "Попередній перегляд відновлюється", "en": "Preview is recovering" }, "note": { "ru": "Sclyp не успел получить кадр. Повторите захват через секунду.", "uk": "Sclyp не встиг отримати кадр. Повторіть захоплення за секунду.", "en": "Sclyp could not read the frame. Try capturing it again in a second." } },
  PREVIEW_ENGINE_UNSUPPORTED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["recover_preview", "send_report"], "params": { "missing": "enum:previewCapability" }, "text": { "ru": "Не удалось запустить предпросмотр видео", "uk": "Не вдалося запустити попередній перегляд відео", "en": "The video preview could not start" }, "note": { "ru": "Для него нужна видеокарта с WebGL 2. Обновите драйвер видеокарты и перезапустите Sclyp. Монтаж, звук и экспорт доступны.", "uk": "Для нього потрібна відеокарта з WebGL 2. Оновіть драйвер відеокарти й перезапустіть Sclyp. Монтаж, звук і експорт доступні.", "en": "It needs a graphics card with WebGL 2. Update the graphics driver and restart Sclyp. Editing, sound and export are available." } },
  PREVIEW_LAYER_REDUCED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "no", "outcome": "done", "actions": ["show_clip"], "text": { "ru": "В предпросмотре видна уменьшенная копия", "uk": "У попередньому перегляді видно зменшену копію", "en": "Preview is showing a smaller copy" }, "note": { "ru": "Sclyp покажет больше деталей, когда копия будет готова и для неё хватит памяти. Экспорт использует оригинал.", "uk": "Sclyp покаже більше деталей, коли копія буде готова й для неї вистачить пам’яті. Для експорту використовується оригінал.", "en": "Sclyp will show more detail when the larger copy is ready and fits in memory. Export uses the original." } },
  PREVIEW_PASS_FAILED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "disable_effect", "send_report"], "text": { "ru": "Видеокарта не смогла нарисовать один клип", "uk": "Відеокарта не змогла намалювати один кліп", "en": "The graphics card could not draw one clip" }, "note": { "ru": "Остальное работает. Отключите эффект на этом клипе или повторите.", "uk": "Решта працює. Вимкніть ефект на цьому кліпі або повторіть.", "en": "Everything else works. Turn off the effect on that clip or try again." } },
  PREVIEW_WORKER_RESTARTED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["recover_preview", "send_report"], "params": { "suspect": "id:clip", "which": "enum:previewPeer" }, "text": { "ru": "Предпросмотр перезапущен", "uk": "Перегляд перезапущено", "en": "Preview restarted" }, "note": { "ru": "Изменения сохранены в редакторе. Проверьте картинку.", "uk": "Зміни збережено в редакторі. Перевірте зображення.", "en": "Your edits are still in the editor. Check the picture." } },
  PROXY_BUSY: { "domain": "preview", "class": "busy", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 5e3, "outcome": "not_done", "actions": ["retry", "show_clip"], "text": { "ru": "Компьютер занят, копия для просмотра пока не создана", "uk": "Комп’ютер зайнятий, копію для перегляду ще не створено", "en": "The computer is busy, so the preview copy is not made yet" }, "note": { "ru": "Создание копии можно повторить чуть позже.", "uk": "Створення копії можна повторити трохи пізніше.", "en": "Try again in a moment." } },
  PROXY_FAILED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip"], "text": { "ru": "Не удалось подготовить копию для просмотра", "uk": "Не вдалося підготувати копію для перегляду", "en": "The preview copy could not be prepared" }, "note": { "ru": "Повторите создание копии для этого клипа.", "uk": "Повторіть створення копії для цього кліпу.", "en": "Try preparing the preview copy again." } },
  PROXY_FOLDER_ESCAPES: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip"], "text": { "ru": "Папка с копиями для просмотра в этом проекте — ссылка на другую папку", "uk": "Папка з копіями для перегляду в цьому проєкті — посилання на іншу папку", "en": "The folder for preview copies in this project is a link to another folder" }, "note": { "ru": "Уберите эту ссылку из папки проекта и нажмите «Повторить». Sclyp создаст обычную папку.", "uk": "Приберіть це посилання з папки проєкту й натисніть «Повторити». Sclyp створить звичайну папку.", "en": "Remove this link from the project folder, then press Retry. Sclyp makes an ordinary folder." } },
  PROXY_MEMORY_LOW: { "domain": "preview", "class": "busy", "severity": "degraded", "scope": "clip", "evidence": "environment", "retry": "after_ms", "retryAfterMs": 15e3, "outcome": "not_done", "actions": ["retry", "show_clip"], "text": { "ru": "Не хватило памяти, копия для просмотра пока не создана", "uk": "Забракло пам’яті, копію для перегляду ще не створено", "en": "The computer ran short of memory, so the preview copy is not made yet" }, "note": { "ru": "Помогает закрыть другие программы. Если копия не появится, нажмите «Повторить».", "uk": "Допомагає закрити інші програми. Якщо копія не з’явиться, натисніть «Повторити».", "en": "Closing other programs helps. If the copy does not appear, press Retry." } },
  PROXY_OUTPUT_OCCUPIED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "show_clip"], "text": { "ru": "Не удалось создать копию для просмотра. Файл с таким именем уже есть", "uk": "Не вдалося створити копію для перегляду. Файл із такою назвою вже є", "en": "Could not create the preview copy. A file with that name already exists" }, "note": { "ru": "Файл сохранён без изменений. Повторите подготовку копии для этого клипа.", "uk": "Файл залишився без змін. Повторіть підготовку копії для цього кліпу.", "en": "The existing file was left untouched. Try preparing the preview copy again." } },
  PROXY_PENDING: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["show_clip"], "text": { "ru": "Облегчённая копия ещё не готова", "uk": "Полегшена копія ще не готова", "en": "The preview copy is not ready yet" }, "note": { "ru": "Можно продолжать просмотр. Когда копия будет готова, редактор сможет использовать её вместо оригинала.", "uk": "Можна продовжувати перегляд. Коли копія буде готова, редактор зможе використовувати її замість оригіналу.", "en": "You can keep watching. When the copy is ready, the editor can use it in place of the original." } },
  REVIEW_SHEET_STALE: { "domain": "preview", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Лист кадров относится к другой версии проекта", "uk": "Аркуш кадрів стосується іншої версії проєкту", "en": "These frames belong to a different edit" }, "note": { "ru": "Начните просмотр кадров заново, чтобы все страницы показывали одну версию проекта.", "uk": "Почніть перегляд кадрів спочатку, щоб усі сторінки показували одну версію проєкту.", "en": "Start the review again so all pages show the same edit." } },
  UI_REFRESH_FAILED: { "domain": "preview", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "engine", "retry": "no", "outcome": "done", "actions": ["reload_editor", "send_report"], "params": { "channel": "enum:listenerChannel" }, "text": { "ru": "Часть окна редактора не обновилась", "uk": "Частина вікна редактора не оновилася", "en": "A part of the editor window did not refresh" }, "note": { "ru": "Правки сохраняются. Если окно выглядит неверно, перезагрузите редактор.", "uk": "Правки зберігаються. Якщо вікно виглядає неправильно, перезавантажте редактор.", "en": "Your edits are kept. If the window looks wrong, reload the editor." } },
  AUTO_ZOOM_NOT_REBUILT: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "effect", "evidence": "document", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Автозум этого фрагмента не удалось пересобрать", "uk": "Автозум цього фрагмента не вдалося перебудувати", "en": "The automatic zoom of this piece could not be rebuilt" }, "note": { "ru": "Он оставлен как был.", "uk": "Його залишено як було.", "en": "It was left as it is." } },
  DRAFT_MEDIA_PRESENT: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip"], "params": { "offenders": "list:struct:draftOffender" }, "text": { "ru": "В ролике остались черновые анимации", "uk": "У ролику залишилися чорнові анімації", "en": "The video still contains draft animations" }, "note": { "ru": "Дождитесь чистового рендера или уберите их.", "uk": "Дочекайтеся чистового рендера або приберіть їх.", "en": "Wait for the final render or remove them." } },
  EDITOR_DOCUMENT_EXTERNAL_CHANGE: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Файлы проекта изменила другая программа", "uk": "Файли проєкту змінила інша програма", "en": "Another program changed the project files" }, "note": { "ru": "Сохраните проект ещё раз: Sclyp отложит её версию и запишет вашу. Если не выйдет, сохраните в другую папку.", "uk": "Збережіть проєкт ще раз: Sclyp відкладе її версію й запише вашу. Якщо не вийде, збережіть в іншу папку.", "en": "Save the project again: Sclyp will keep its version aside and write yours. If that fails, save to another folder." } },
  EDITOR_DOCUMENT_OUTSIDE_COPY_FAILED: { "domain": "project", "class": "conflict", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk"], "text": { "ru": "Изменения в редакторе изображений не сохранены: не вышло отложить копию чужого файла", "uk": "Зміни в редакторі зображень не збережено: не вдалося відкласти копію чужого файлу", "en": "The image editor changes are not saved: a copy of the file changed outside could not be kept" }, "note": { "ru": "Не закрывайте окно. Освободите место на диске, Sclyp сохранит при следующем изменении.", "uk": "Не закривайте вікно. Звільніть місце на диску, Sclyp збереже під час наступної зміни.", "en": "Keep the window open. Free some disk space; Sclyp saves with the next change." } },
  ENTITY_PARKED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["restore_parked", "send_report"], "params": { "rule": "enum:parkRule" }, "text": { "ru": "Часть проекта повреждена и отложена в сторону", "uk": "Частину проєкту пошкоджено й відкладено вбік", "en": "A part of the project is damaged and was set aside" }, "note": { "ru": "Остальное работает. Восстановите её в списке проблем.", "uk": "Решта працює. Відновіть її у списку проблем.", "en": "Everything else works. Restore it from the list of problems." } },
  ENTITY_REPAIRED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "no", "outcome": "unknown", "actions": [], "params": { "rule": "enum:repairRule" }, "text": { "ru": "Повреждённая часть проекта исправлена при открытии", "uk": "Пошкоджену частину проєкту виправлено під час відкриття", "en": "A damaged part of the project was repaired when it opened" }, "note": { "ru": "Проверьте это место на таймлайне.", "uk": "Перевірте це місце на таймлайні.", "en": "Check that place on the timeline." } },
  MEDIA_ACCESS_UNAVAILABLE: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Часть файлов проекта сейчас недоступна", "uk": "Частина файлів проєкту зараз недоступна", "en": "Some files of the project are not available now" }, "note": { "ru": "Монтаж цел. Закройте другие окна Sclyp и откройте проект ещё раз.", "uk": "Монтаж цілий. Закрийте інші вікна Sclyp і відкрийте проєкт ще раз.", "en": "The edit is intact. Close other Sclyp windows and open the project again." } },
  MOMENT_UNAVAILABLE: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "moment", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_in_folder", "send_report"], "text": { "ru": "Не удалось открыть момент", "uk": "Не вдалося відкрити момент", "en": "This moment could not be opened" }, "note": { "ru": "Остальные моменты доступны. Восстановите файл момента из копии проекта и откройте проект заново.", "uk": "Решта моментів доступні. Відновіть файл моменту з копії проєкту й відкрийте проєкт знову.", "en": "The other moments are available. Restore the moment file from a copy of the project and reopen it." } },
  NLE_DISCARD_UNCERTAIN: { "domain": "project", "class": "in_use", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось подтвердить, что правки отложены", "uk": "Не вдалося підтвердити, що правки відкладено", "en": "Sclyp could not confirm that the changes were set aside" }, "note": { "ru": "Обе версии целы. При следующем открытии Sclyp спросит, какую показать.", "uk": "Обидві версії цілі. Під час наступного відкриття Sclyp запитає, яку показати.", "en": "Both versions are kept. The next opening asks which one to show." } },
  NLE_PROJECT_FILE_MISSING: { "domain": "project", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project"], "text": { "ru": "В этой папке нет файла проекта", "uk": "У цій папці немає файла проєкту", "en": "This folder has no project file" }, "note": { "ru": "Восстановить его не из чего. Выберите другую папку или копию проекта.", "uk": "Відновити його немає з чого. Виберіть іншу папку або копію проєкту.", "en": "There is nothing to restore it from. Choose another folder or a copy of the project." } },
  NLE_PROJECT_NOT_CREATED: { "domain": "project", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Монтаж ещё не сохранён как проект", "uk": "Монтаж ще не збережено як проєкт", "en": "This edit has not been saved as a project yet" }, "note": { "ru": "Правки есть только в открытом редакторе.", "uk": "Правки є лише у відкритому редакторі.", "en": "The changes exist only in the open editor." } },
  NLE_PROJECT_OTHER_OPENING: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Этот проект уже открыли заново", "uk": "Цей проєкт уже відкрили знову", "en": "This project has been opened again" }, "note": { "ru": "Закройте этот редактор и работайте в новом.", "uk": "Закрийте цей редактор і працюйте в новому.", "en": "Close this editor and work in the newer one." } },
  NLE_PROJECT_UNDECIDED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "В проекте две версии, и одну нужно выбрать", "uk": "У проєкті дві версії, і одну треба вибрати", "en": "The project has two versions, and one has to be chosen" }, "note": { "ru": "Откройте проект в редакторе: он спросит, какую оставить.", "uk": "Відкрийте проєкт у редакторі: він запитає, яку залишити.", "en": "Open the project in the editor: it asks which one to keep." } },
  NLE_RECOVERY_NEWER_VERSION: { "domain": "project", "class": "unsupported", "severity": "refused", "scope": "project", "evidence": "document", "retry": "no", "outcome": "unknown", "actions": ["update_app"], "text": { "ru": "Несохранённые правки записала более новая версия Sclyp", "uk": "Незбережені правки записала новіша версія Sclyp", "en": "The unsaved changes were written by a newer version of Sclyp" }, "note": { "ru": "Обновите Sclyp, чтобы открыть проект. Его файлы не изменены.", "uk": "Оновіть Sclyp, щоб відкрити проєкт. Його файли не змінено.", "en": "Update Sclyp to open the project. Its files have not changed." } },
  NLE_RECOVERY_SET_ASIDE_FAILED: { "domain": "project", "class": "in_use", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Не удалось отложить несохранённые изменения", "uk": "Не вдалося відкласти незбережені зміни", "en": "The unsaved changes could not be set aside" }, "note": { "ru": "Проект остаётся открытым. Проверьте, доступны ли его файлы, и повторите.", "uk": "Проєкт залишається відкритим. Перевірте, чи доступні його файли, і повторіть.", "en": "The project stays open. Check that its files are available and try again." } },
  NLE_SAVE_FILES_HELD: { "domain": "project", "class": "in_use", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Проект не сохранён: его файлы держит другая программа", "uk": "Проєкт не збережено: його файли тримає інша програма", "en": "Project not saved: another program is holding its files" }, "note": { "ru": "Не закрывайте редактор. Закройте программу, которая работает с папкой проекта, и сохраните ещё раз.", "uk": "Не закривайте редактор. Закрийте програму, яка працює з папкою проєкту, і збережіть ще раз.", "en": "Keep the editor open. Close the program that uses the project folder, then save again." } },
  NLE_SAVE_NOT_IN_PLACE: { "domain": "project", "class": "in_use", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry"], "text": { "ru": "Файл проекта не удалось записать на его место", "uk": "Файл проєкту не вдалося записати на його місце", "en": "The project file could not be put in its place" }, "note": { "ru": "Правки записаны отдельно. Sclyp попробует ещё раз сам.", "uk": "Правки записано окремо. Sclyp спробує ще раз сам.", "en": "The changes are stored separately. Sclyp tries again by itself." } },
  NLE_SAVE_OTHER_VERSION: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["retry"], "params": { "contentId": "hash" }, "text": { "ru": "Проект не сохранён: его файл изменила другая программа", "uk": "Проєкт не збережено: його файл змінила інша програма", "en": "Project not saved: another program changed its file" }, "note": { "ru": "Выберите в редакторе, какую версию оставить. Вторая останется в папке проекта.", "uk": "Виберіть у редакторі, яку версію залишити. Друга залишиться в папці проєкту.", "en": "Choose in the editor which version to keep. The other one stays in the project folder." } },
  NLE_UPDATE_EXTERNAL_CHANGE: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Файлы проекта изменила другая программа", "uk": "Файли проєкту змінила інша програма", "en": "Another program changed the project files" }, "note": { "ru": "Откройте проект заново: правки сохранились. Если не выйдет, сохраните в другую папку.", "uk": "Відкрийте проєкт знову: правки збереглися. Якщо не вийде, збережіть в іншу папку.", "en": "Open the project again: the edits are kept. If that fails, save to another folder." } },
  NLE_UPDATE_OUTSIDE_COPY_FAILED: { "domain": "project", "class": "conflict", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "free_disk", "save_as"], "text": { "ru": "Проект не сохранён: файлы изменила другая программа, и отложить их копию не вышло", "uk": "Проєкт не збережено: файли змінила інша програма, і відкласти їхню копію не вдалося", "en": "Project not saved: another program changed its files, and a copy of them could not be kept" }, "note": { "ru": "Не закрывайте редактор. Проверьте место на диске и права на папку проекта, затем сохраните ещё раз.", "uk": "Не закривайте редактор. Перевірте місце на диску й права на папку проєкту, потім збережіть ще раз.", "en": "Keep the editor open. Check the disk space and the project folder permissions, then save again." } },
  NLE_UPDATE_PACKAGE_MISSING: { "domain": "project", "class": "not_found", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Проект не сохранён: его папка недоступна", "uk": "Проєкт не збережено: його папка недоступна", "en": "Project not saved: its folder is not available" }, "note": { "ru": "Верните папку на место или подключите диск, затем сохраните ещё раз.", "uk": "Поверніть папку на місце або під’єднайте диск, потім збережіть ще раз.", "en": "Put the folder back or connect its drive, then save again." } },
  NLE_UPDATE_REELS_STILL_MOUNTED: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 1e3, "outcome": "not_done", "actions": [], "text": { "ru": "Прошлый проект ещё закрывается", "uk": "Попередній проєкт ще закривається", "en": "The previous project is still closing" }, "note": { "ru": "Подождите немного и повторите.", "uk": "Зачекайте трохи й повторіть.", "en": "Wait a moment and try again." } },
  NLE_UPDATE_SAVE_RUNNING: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": [], "text": { "ru": "Проект ещё сохраняется", "uk": "Проєкт ще зберігається", "en": "The project is still being saved" }, "note": { "ru": "Подождите немного и повторите. Если диск не отвечает, проверьте его.", "uk": "Зачекайте трохи й повторіть. Якщо диск не відповідає, перевірте його.", "en": "Wait a moment and try again. If the drive does not respond, check it." } },
  NLE_VERSION_NOT_CHOSEN: { "domain": "project", "class": "cancelled", "severity": "refused", "scope": "project", "evidence": "document", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Проект не открыт: версия не выбрана", "uk": "Проєкт не відкрито: версію не вибрано", "en": "Project not opened: no version was chosen" }, "note": { "ru": "Его файлы не изменены.", "uk": "Його файли не змінено.", "en": "Its files have not changed." } },
  PARKED_PARENT_MISSING: { "domain": "project", "class": "not_found", "severity": "refused", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Эту часть некуда вернуть", "uk": "Цю частину нікуди повернути", "en": "There is nowhere to put that part back" }, "note": { "ru": "Дорожки или клипа, где она была, в проекте нет. Если они тоже отложены, сначала верните их.", "uk": "Доріжки або кліпа, де вона була, у проєкті немає. Якщо їх теж відкладено, спочатку поверніть їх.", "en": "The track or clip it belonged to is not in the project. If that was set aside too, restore it first." } },
  PARKED_PLACE_TAKEN: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["restore_parked"], "text": { "ru": "Место этой части на таймлайне занято", "uk": "Місце цієї частини на таймлайні зайняте", "en": "Something else is in the place of that part" }, "note": { "ru": "Освободите его и верните часть ещё раз.", "uk": "Звільніть його й поверніть частину ще раз.", "en": "Clear the place, then restore the part again." } },
  PARKED_STILL_DAMAGED: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Эта часть всё ещё повреждена", "uk": "Цю частину досі пошкоджено", "en": "That part is still damaged" }, "note": { "ru": "Вернуть её в таком виде нельзя. Она сохранена в папке проекта.", "uk": "Повернути її в такому вигляді не можна. Її збережено в папці проєкту.", "en": "It cannot be put back as it is. It is kept in the project folder." } },
  PROJECT_ALREADY_EXISTS: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проект уже существует", "uk": "Проєкт уже існує", "en": "The project already exists" }, "note": { "ru": "Выберите другое имя.", "uk": "Виберіть іншу назву.", "en": "Choose a different name." } },
  PROJECT_CAMERA_ATTACHED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "document", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "В проект добавлена запись камеры", "uk": "До проєкту додано запис камери", "en": "A camera recording was added to the project" }, "note": { "ru": "Файл лежал в папке проекта, но его не было на таймлайне. Проверьте дорожку Webcam.", "uk": "Файл лежав у папці проєкту, але його не було на таймлайні. Перевірте доріжку Webcam.", "en": "The file was in the project folder but not on the timeline. Check the Webcam track." } },
  PROJECT_CAMERA_NOT_READY: { "domain": "project", "class": "in_use", "severity": "degraded", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Записи с камеры ещё нет в проекте", "uk": "Запису з камери ще немає в проєкті", "en": "The camera recording is not in the project yet" }, "note": { "ru": "Sclyp ещё проверяет её. Откройте проект ещё раз через несколько минут, и она появится.", "uk": "Sclyp ще перевіряє його. Відкрийте проєкт ще раз за кілька хвилин, і він з’явиться.", "en": "Sclyp is still checking it. Open the project again in a few minutes, and it will be there." } },
  PROJECT_COPY_MEDIA_MISSING: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "В папке проекта не хватает файла", "uk": "У папці проєкту бракує файлу", "en": "A file is missing from the project folder" }, "note": { "ru": "Восстановите файл и сохраните копию ещё раз. Исходный проект остаётся открытым.", "uk": "Відновіть файл і збережіть копію ще раз. Початковий проєкт залишається відкритим.", "en": "Restore the file and save a copy again. The original project is still open." } },
  PROJECT_COPY_UNSUPPORTED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось скопировать один из файлов проекта", "uk": "Не вдалося скопіювати один із файлів проєкту", "en": "A project file could not be copied" }, "note": { "ru": "Проверьте файлы в папке проекта. Исходный проект остаётся открытым.", "uk": "Перевірте файли в папці проєкту. Початковий проєкт залишається відкритим.", "en": "Check the files in the project folder. The original project is still open." } },
  PROJECT_DAMAGED: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project", "forget_recent"], "params": { "part": "place", "rule": "id:project" }, "text": { "ru": "Файлы проекта повреждены", "uk": "Файли проєкту пошкоджено", "en": "The project files are damaged" }, "note": { "ru": "Выберите другую копию проекта.", "uk": "Виберіть іншу копію проєкту.", "en": "Choose another copy of the project." } },
  PROJECT_DIRECTORY_CHANGED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project"], "text": { "ru": "Папка проекта изменилась", "uk": "Папка проєкту змінилася", "en": "The project folder has changed" }, "note": { "ru": "Выберите папку заново.", "uk": "Виберіть папку знову.", "en": "Choose the folder again." } },
  PROJECT_FINISHING: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": [], "text": { "ru": "Закрытый проект ещё заканчивает работу", "uk": "Закритий проєкт ще завершує роботу", "en": "The closed project is still finishing its work" }, "note": { "ru": "Подождите немного и откройте его снова.", "uk": "Зачекайте трохи й відкрийте його знову.", "en": "Wait a moment and open it again." } },
  PROJECT_IN_USE: { "domain": "project", "class": "in_use", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["show_background", "show_window", "retry"], "params": { "holder": "enum:projectHolder" }, "text": { "ru": "Проект уже открыт", "uk": "Проєкт уже відкрито", "en": "The project is already open" }, "note": { "ru": "Выберите «Задачи» → «Показать проект» или значок Sclyp.", "uk": "Виберіть «Завдання» → «Показати проєкт» або значок Sclyp.", "en": "Choose Tasks → Show project, or the Sclyp icon." } },
  PROJECT_LOCK_UNAVAILABLE: { "domain": "project", "class": "permission", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нет доступа для записи в папку проекта", "uk": "Немає доступу для запису в папку проєкту", "en": "Sclyp cannot write to the project folder" }, "note": { "ru": "Проверьте права на эту папку.", "uk": "Перевірте права на цю папку.", "en": "Check the permissions of that folder." } },
  PROJECT_NEWER_FORMAT: { "domain": "project", "class": "unsupported", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project", "forget_recent"], "text": { "ru": "Проект создан в более новой версии Sclyp", "uk": "Проєкт створено в новішій версії Sclyp", "en": "This project needs a newer version of Sclyp" }, "note": { "ru": "Обновите Sclyp или выберите другую копию.", "uk": "Оновіть Sclyp або виберіть іншу копію.", "en": "Update Sclyp or choose another copy." } },
  PROJECT_NOT_FOUND: { "domain": "project", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project", "forget_recent"], "params": { "level": "enum:projectLevel" }, "text": { "ru": "Проект не найден", "uk": "Проєкт не знайдено", "en": "Project not found" }, "note": { "ru": "Найдите папку проекта или уберите его из недавних.", "uk": "Знайдіть папку проєкту або приберіть його з нещодавніх.", "en": "Locate the project folder or remove it from recent projects." } },
  PROJECT_NOT_PACKAGE: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["locate_project", "forget_recent"], "text": { "ru": "Это не проект Sclyp", "uk": "Це не проєкт Sclyp", "en": "This is not a Sclyp project" }, "note": { "ru": "Выберите папку проекта Sclyp.", "uk": "Виберіть папку проєкту Sclyp.", "en": "Choose a Sclyp project folder." } },
  PROJECT_NO_ACCESS: { "domain": "project", "class": "permission", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "locate_project"], "text": { "ru": "Нет доступа к проекту", "uk": "Немає доступу до проєкту", "en": "Access to the project was denied" }, "note": { "ru": "Проверьте права на папку и повторите попытку.", "uk": "Перевірте права на папку й повторіть спробу.", "en": "Check folder permissions and try again." } },
  PROJECT_PATH_REQUIRED: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["save_as"], "text": { "ru": "Проект ещё не сохранён на диск", "uk": "Проєкт ще не збережено на диск", "en": "The project is not saved to disk yet" }, "note": { "ru": "Сохраните его в папку и повторите.", "uk": "Збережіть його в папку й повторіть.", "en": "Save it to a folder and try again." } },
  PROJECT_RECOVERY_LINKED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Папка recovery в проекте ведёт в другое место", "uk": "Папка recovery у проєкті веде в інше місце", "en": "The recovery folder of the project leads to another place" }, "note": { "ru": "Это ссылка, и Sclyp туда не пишет. Верните саму папку в проект, чтобы сохранять его.", "uk": "Це посилання, і Sclyp туди не пише. Поверніть саму папку в проєкт, щоб зберігати його.", "en": "It is a link, and Sclyp does not write there. Move the folder itself back into the project to save it." } },
  PROJECT_SOUND_REALIGNED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "document", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Звук записи совмещён с картинкой", "uk": "Звук запису суміщено з картинкою", "en": "The recording's sound now matches its picture" }, "note": { "ru": "В старой записи звук начинался раньше картинки. Лишнее начало убрано, проверьте начало записи.", "uk": "У старому записі звук починався раніше за картинку. Зайвий початок прибрано, перевірте початок запису.", "en": "It used to begin too early. The extra start was cut, please check the beginning." } },
  PROJECT_TOO_LARGE: { "domain": "project", "class": "invalid_input", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "actual": "count", "limit": "count", "measure": "enum:projectMeasure" }, "text": { "ru": "После правки получится {actual} при лимите {limit}", "uk": "Після зміни вийде {actual} за ліміту {limit}", "en": "This edit would reach {actual} against a limit of {limit}" }, "note": { "ru": "Сократите проект или перенесите часть монтажа в отдельный проект.", "uk": "Скоротіть проєкт або перенесіть частину монтажу в окремий проєкт.", "en": "Shorten the project or move some of the timeline to a separate project." } },
  PROJECT_UNAVAILABLE: { "domain": "project", "class": "offline", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "locate_project"], "text": { "ru": "Не удалось прочитать проект", "uk": "Не вдалося прочитати проєкт", "en": "Could not read the project" }, "note": { "ru": "Проверьте подключение диска и повторите попытку.", "uk": "Перевірте підключення диска й повторіть спробу.", "en": "Check the drive connection and try again." } },
  REELS_DOCUMENT_COPY_BUSY: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 2e3, "outcome": "not_done", "actions": ["retry"], "params": { "copy": "path", "original": "path" }, "text": { "ru": "Это копия проекта, который сейчас сохраняется", "uk": "Це копія проєкту, який зараз зберігається", "en": "This is a copy of a project that is being saved right now" }, "note": { "ru": "Дождитесь конца сохранения и нажмите «Повторить».", "uk": "Дочекайтеся кінця збереження й натисніть «Повторити».", "en": "Wait until the save ends and choose Retry." } },
  REELS_DOCUMENT_NOT_ADMITTED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "same_request", "outcome": "not_done", "actions": ["retry"], "text": { "ru": "Sclyp потерял связь с открытым проектом", "uk": "Sclyp втратив зв’язок із відкритим проєктом", "en": "Sclyp lost track of the open project" }, "note": { "ru": "Сохраните проект ещё раз.", "uk": "Збережіть проєкт ще раз.", "en": "Save the project again." } },
  REELS_RECOVERY_REQUIRED: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_in_folder", "send_report"], "text": { "ru": "Нельзя сохранить проект без недоступных файлов", "uk": "Не можна зберегти проєкт без недоступних файлів", "en": "The project cannot be saved without its unavailable files" }, "note": { "ru": "Сохраните правки в исходной папке проекта. Перед созданием копии восстановите недоступные файлы.", "uk": "Збережіть зміни у вихідній папці проєкту. Перш ніж створити копію, відновіть недоступні файли.", "en": "Save edits in the original project folder. Restore the unavailable files before making a copy." } },
  REELS_SIDECAR_MISSING: { "domain": "project", "class": "not_found", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "same_request", "outcome": "not_done", "actions": ["retry"], "params": { "hashes": "list:hash" }, "text": { "ru": "В папке проекта не хватает части файлов", "uk": "У папці проєкту бракує частини файлів", "en": "Some files are missing from the project folder" }, "note": { "ru": "Сохраните проект ещё раз: Sclyp запишет их заново.", "uk": "Збережіть проєкт ще раз: Sclyp запише їх знову.", "en": "Save the project again: Sclyp will write them anew." } },
  REELS_UPDATE_EXTERNAL_CHANGE: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Файлы проекта изменила другая программа", "uk": "Файли проєкту змінила інша програма", "en": "Another program changed the project files" }, "note": { "ru": "Сохраните проект ещё раз: Sclyp отложит её версию и запишет вашу. Если не выйдет, сохраните в другую папку.", "uk": "Збережіть проєкт ще раз: Sclyp відкладе її версію й запише вашу. Якщо не вийде, збережіть в іншу папку.", "en": "Save the project again: Sclyp will keep its version aside and write yours. If that fails, save to another folder." } },
  REELS_UPDATE_MISSING_OWNERS: { "domain": "project", "class": "conflict", "severity": "failed", "scope": "project", "evidence": "timing", "retry": "same_request", "outcome": "not_done", "actions": ["retry", "save_as"], "text": { "ru": "Не удалось подтвердить сохранение проекта", "uk": "Не вдалося підтвердити збереження проєкту", "en": "Could not confirm that the project was saved" }, "note": { "ru": "Не закрывайте редактор и сохраните ещё раз.", "uk": "Не закривайте редактор і збережіть ще раз.", "en": "Keep the editor open and save again." } },
  REELS_UPDATE_MONTAGE_STILL_MOUNTED: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 1e3, "outcome": "not_done", "actions": [], "text": { "ru": "Прошлый проект ещё закрывается", "uk": "Попередній проєкт ще закривається", "en": "The previous project is still closing" }, "note": { "ru": "Подождите немного и повторите.", "uk": "Зачекайте трохи й повторіть.", "en": "Wait a moment and try again." } },
  REELS_UPDATE_OUTSIDE_COPY_FAILED: { "domain": "project", "class": "conflict", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "free_disk", "save_as"], "text": { "ru": "Проект не сохранён: файлы изменила другая программа, и отложить их копию не вышло", "uk": "Проєкт не збережено: файли змінила інша програма, і відкласти їхню копію не вдалося", "en": "Project not saved: another program changed its files, and a copy of them could not be kept" }, "note": { "ru": "Не закрывайте редактор. Проверьте место на диске и права на папку проекта, затем сохраните ещё раз.", "uk": "Не закривайте редактор. Перевірте місце на диску й права на папку проєкту, потім збережіть ще раз.", "en": "Keep the editor open. Check the disk space and the project folder permissions, then save again." } },
  REELS_UPDATE_PACKAGE_MISSING: { "domain": "project", "class": "not_found", "severity": "failed", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Проект не сохранён: его папка недоступна", "uk": "Проєкт не збережено: його папка недоступна", "en": "Project not saved: its folder is not available" }, "note": { "ru": "Верните папку на место или подключите диск, затем сохраните ещё раз.", "uk": "Поверніть папку на місце або під’єднайте диск, потім збережіть ще раз.", "en": "Put the folder back or connect its drive, then save again." } },
  REELS_UPDATE_SAVE_RUNNING: { "domain": "project", "class": "busy", "severity": "refused", "scope": "project", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": [], "text": { "ru": "Проект ещё сохраняется", "uk": "Проєкт ще зберігається", "en": "The project is still being saved" }, "note": { "ru": "Подождите немного и повторите. Если диск не отвечает, проверьте его.", "uk": "Зачекайте трохи й повторіть. Якщо диск не відповідає, перевірте його.", "en": "Wait a moment and try again. If the drive does not respond, check it." } },
  REVERT_CONFLICT: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "assetId": "id:asset", "clipId": "id:clip", "effectId": "id:effect", "entity": "enum:revertEntity", "fields": "list:id", "reason": "enum:revertReason", "trackId": "id:track" }, "text": { "ru": "Эту правку нельзя отменить отдельно, не задев более поздние изменения", "uk": "Цю зміну не можна скасувати окремо, не зачепивши пізніші зміни", "en": "This edit cannot be taken back alone without breaking later changes" }, "note": { "ru": "Измените нужный элемент вручную или отмените правки по порядку.", "uk": "Змініть потрібний елемент вручну або скасуйте зміни по черзі.", "en": "Edit the affected item directly, or undo the edits in order." } },
  REVERT_OTHER_MOMENT: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "moment", "evidence": "document", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "momentId": "id:moment" }, "text": { "ru": "Эта правка сделана в другом моменте", "uk": "Цю зміну зроблено в іншому моменті", "en": "This edit was made in another moment" }, "note": { "ru": "Откройте этот момент и повторите.", "uk": "Відкрийте цей момент і повторіть.", "en": "Open that moment and try again." } },
  REVERT_UNAVAILABLE: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "params": { "assetIds": "list:id", "clipIds": "list:id", "effectIds": "list:id", "trackIds": "list:id" }, "text": { "ru": "Данные для возврата этой правки больше недоступны", "uk": "Дані для скасування цієї зміни більше недоступні", "en": "The values needed to revert this edit are no longer available" }, "note": { "ru": "Проверьте историю отмены или исправьте нужный элемент вручную.", "uk": "Перевірте історію скасувань або виправте потрібний елемент вручну.", "en": "Check the undo history or edit the affected item directly." } },
  SAVE_RESYNCED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Редактор повторно передал проект для сохранения", "uk": "Редактор повторно передав проєкт для збереження", "en": "The editor sent the project again for saving" }, "note": { "ru": "Версии разошлись. Редактор сверил полную копию проекта.", "uk": "Версії розійшлися. Редактор звірив повну копію проєкту.", "en": "The revisions differed. The editor checked a full copy of the project." } },
  SUBSYSTEM_DEGRADED: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "params": { "name": "enum:openStep" }, "text": { "ru": "Один из шагов открытия проекта не удался", "uk": "Один із кроків відкриття проєкту не вдався", "en": "One step of opening the project failed" }, "note": { "ru": "Проект открыт, остальное работает. Sclyp попробует ещё раз при следующем открытии.", "uk": "Проєкт відкрито, решта працює. Sclyp спробує ще раз під час наступного відкриття.", "en": "The project is open and everything else works. Sclyp tries again the next time it opens." } },
  TRANSCRIPT_LOST: { "domain": "project", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["retranscribe", "send_report"], "text": { "ru": "Расшифровка недоступна", "uk": "Розшифровка недоступна", "en": "The transcript is unavailable" }, "note": { "ru": "Восстановите файл расшифровки из копии проекта или расшифруйте запись заново.", "uk": "Відновіть файл розшифровки з копії проєкту або розшифруйте запис знову.", "en": "Restore the transcript file from a copy of the project or transcribe the recording again." } },
  UNSAVED_CHANGES: { "domain": "project", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry", "save_as"], "text": { "ru": "Последние изменения не сохранены", "uk": "Останні зміни не збережено", "en": "The latest changes are not saved" }, "note": { "ru": "Не закрывайте редактор, пока не сохраните проект.", "uk": "Не закривайте редактор, доки не збережете проєкт.", "en": "Do not close the editor until the project is saved." } },
  PUBLISH_ANALYTICS_CAPACITY: { "domain": "publishing", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сейчас нельзя подключить ещё один канал к облачному сбору", "uk": "Зараз не можна підключити ще один канал до хмарного збору", "en": "Background sync has reached its connection limit" }, "note": { "ru": "Локальная аналитика и публикации доступны. Попробуйте подключить канал позже.", "uk": "Локальна аналітика й публікації доступні. Спробуйте підключити канал пізніше.", "en": "Local analytics and publishing remain available. Try connecting the channel later." } },
  PUBLISH_CANCELLED: { "domain": "publishing", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Действие отменено", "uk": "Дію скасовано", "en": "Action cancelled" }, "note": { "ru": "Проверьте статус передачи в списке публикаций.", "uk": "Перевірте стан передавання у списку публікацій.", "en": "Check the transfer in Publications." } },
  PUBLISH_CONFLICT: { "domain": "publishing", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Данные публикации изменились", "uk": "Дані публікації змінилися", "en": "Publication changed" }, "note": { "ru": "Обновите список и проверьте изменения перед подтверждением.", "uk": "Оновіть список і перевірте зміни перед підтвердженням.", "en": "Refresh the list and review the changes before confirming." } },
  PUBLISH_CONNECT_EXPIRED: { "domain": "publishing", "class": "account", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Время подключения истекло", "uk": "Час підключення минув", "en": "Connection timed out" }, "note": { "ru": "Начните подключение заново.", "uk": "Почніть підключення заново.", "en": "Start connecting again." } },
  PUBLISH_DISABLED: { "domain": "publishing", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Подключение ещё недоступно", "uk": "Підключення ще недоступне", "en": "Connection unavailable in this build" }, "note": { "ru": "Можно сохранить ролик в плане и подключить канал позже.", "uk": "Можна зберегти ролик у плані й підключити канал пізніше.", "en": "Save the video in your plan and connect a channel later." } },
  PUBLISH_DUPLICATE: { "domain": "publishing", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Это видео уже отправляли на этот канал", "uk": "Це відео вже надсилали на цей канал", "en": "This video has already been sent to this channel" }, "note": { "ru": "Проверьте предыдущую отправку. Новая создаст копию.", "uk": "Перевірте попереднє надсилання. Нове створить копію.", "en": "Check the previous submission. A new one creates a copy." } },
  PUBLISH_FILE_CHANGED: { "domain": "publishing", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Исходный файл изменился или недоступен", "uk": "Вихідний файл змінився або недоступний", "en": "Source file changed or unavailable" }, "note": { "ru": "Выберите файл заново и проверьте его перед отправкой.", "uk": "Виберіть файл знову й перевірте його перед надсиланням.", "en": "Select the file again and review it before sending." } },
  PUBLISH_INPUT: { "domain": "publishing", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проверьте данные публикации", "uk": "Перевірте дані публікації", "en": "Check the publication settings" }, "note": { "ru": "Уточните название, аудиторию и параметры выбранных каналов.", "uk": "Уточніть назву, аудиторію й параметри вибраних каналів.", "en": "Check the title, audience and settings for each destination." } },
  PUBLISH_INSTAGRAM_TRIAL_UNAVAILABLE: { "domain": "publishing", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Пробный Reel не отправлен", "uk": "Пробний Reel не надіслано", "en": "Trial Reel not sent" }, "note": { "ru": "При проверке у профиля было меньше 200 подписчиков. Повторите после роста аудитории или выберите обычный Reel в черновике.", "uk": "Під час перевірки профіль мав менше 200 підписників. Повторіть після зростання аудиторії або виберіть звичайний Reel у чернетці.", "en": "The profile had fewer than 200 followers at the last check. Retry after reaching 200 or choose a standard Reel in a draft." } },
  PUBLISH_INVALID_COVER: { "domain": "publishing", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Обложка недоступна", "uk": "Обкладинка недоступна", "en": "Cover unavailable" }, "note": { "ru": "Выберите другой кадр или картинку JPG или PNG для YouTube.", "uk": "Виберіть інший кадр або зображення JPG чи PNG для YouTube.", "en": "Choose another frame or a JPG or PNG image for YouTube." } },
  PUBLISH_INVALID_MEDIA: { "domain": "publishing", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось подготовить видео", "uk": "Не вдалося підготувати відео", "en": "Unable to prepare video" }, "note": { "ru": "Выберите готовый MP4 с поддерживаемым форматом и длительностью.", "uk": "Виберіть готовий MP4 з підтримуваним форматом і тривалістю.", "en": "Select a completed MP4 with a supported format and duration." } },
  PUBLISH_LIMIT: { "domain": "publishing", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Достигнут лимит публикаций", "uk": "Досягнуто ліміту публікацій", "en": "Publishing limit reached" }, "note": { "ru": "Проверьте очередь и доступную квоту площадки перед новой отправкой.", "uk": "Перевірте чергу й доступну квоту платформи перед новим надсиланням.", "en": "Check the queue and platform quota before another submission." } },
  PUBLISH_MISSING: { "domain": "publishing", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Публикация недоступна", "uk": "Публікація недоступна", "en": "Publication unavailable" }, "note": { "ru": "Обновите список и выберите ролик заново.", "uk": "Оновіть список і виберіть ролик ще раз.", "en": "Refresh the list and select the video again." } },
  PUBLISH_PERMISSION: { "domain": "publishing", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нет разрешения на это действие", "uk": "Немає дозволу на цю дію", "en": "Permission required" }, "note": { "ru": "Проверьте доступ к каналу и разрешения для агента.", "uk": "Перевірте доступ до каналу й дозволи для агента.", "en": "Check channel access and permissions for the agent." } },
  PUBLISH_REJECTED: { "domain": "publishing", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Площадка отклонила запрос", "uk": "Платформа відхилила запит", "en": "Platform declined the request" }, "note": { "ru": "Проверьте права канала, формат ролика и выбранные параметры.", "uk": "Перевірте права каналу, формат ролика й вибрані параметри.", "en": "Check the channel permissions, video format and settings." } },
  PUBLISH_SCHEDULE: { "domain": "publishing", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проверьте время выхода", "uk": "Перевірте час публікації", "en": "Check the publication time" }, "note": { "ru": "Выберите часовой пояс и оставьте больше времени на загрузку.", "uk": "Виберіть часовий пояс і залиште більше часу на завантаження.", "en": "Choose a time zone and allow more time for uploading." } },
  PUBLISH_SIGNED_OUT: { "domain": "publishing", "class": "account", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нужен вход в Sclyp", "uk": "Потрібен вхід до Sclyp", "en": "Sign in to Sclyp" }, "note": { "ru": "Войдите в свой аккаунт, чтобы открыть его публикации.", "uk": "Увійдіть у свій обліковий запис, щоб відкрити його публікації.", "en": "Sign in to open your own publishing queue." } },
  PUBLISH_STORAGE: { "domain": "publishing", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Очередь публикаций недоступна", "uk": "Черга публікацій недоступна", "en": "Publication queue unavailable" }, "note": { "ru": "Проверьте свободное место и доступ к хранилищу. Не отправляйте видео повторно до сверки статуса.", "uk": "Перевірте вільне місце й доступ до сховища. Не надсилайте відео повторно до звірки стану.", "en": "Check disk space and storage access. Verify status before sending again." } },
  PUBLISH_TAGS: { "domain": "publishing", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проверьте теги YouTube", "uk": "Перевірте теги YouTube", "en": "Check YouTube tags" }, "note": { "ru": "Уберите повторы и проверьте длину тегов. Общий лимит — 500 символов.", "uk": "Приберіть повтори й перевірте довжину тегів. Загальна межа — 500 символів.", "en": "Remove duplicates and check the lengths. Tags have a combined limit of 500 characters." } },
  PUBLISH_TARGET: { "domain": "publishing", "class": "account", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось подтвердить канал", "uk": "Не вдалося підтвердити канал", "en": "Unable to verify channel" }, "note": { "ru": "Войдите снова и выберите тот же канал в разделе «Каналы».", "uk": "Увійдіть знову й виберіть той самий канал у розділі «Канали».", "en": "Reconnect the same destination in Channels." } },
  PUBLISH_UNAVAILABLE: { "domain": "publishing", "class": "offline", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Площадка недоступна", "uk": "Платформа недоступна", "en": "Platform unavailable" }, "note": { "ru": "Проверьте интернет и обновите статус публикации.", "uk": "Перевірте інтернет і оновіть стан публікації.", "en": "Check your connection and refresh the publication status." } },
  PUBLISH_UNCERTAIN: { "domain": "publishing", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Площадка не подтвердила результат", "uk": "Платформа не підтвердила результат", "en": "The platform did not confirm the result" }, "note": { "ru": "Проверьте статус перед повторной отправкой, чтобы не создать копию.", "uk": "Перевірте стан перед повторним надсиланням, щоб не створити копію.", "en": "Check status before sending again to avoid a duplicate." } },
  IMAGE_CHECK: { "domain": "recipe", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось проверить изображение", "uk": "Не вдалося перевірити зображення", "en": "Sclyp could not check the image" }, "note": { "ru": "Выберите другое изображение или заново сохраните файл в формате PNG или JPEG.", "uk": "Виберіть інше зображення або збережіть файл повторно у форматі PNG чи JPEG.", "en": "Choose another picture or save the file again as PNG or JPEG." } },
  IMAGE_INVALID: { "domain": "recipe", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Это изображение не подходит для Лавки", "uk": "Це зображення не підходить для Крамниці", "en": "The shop cannot use this image" }, "note": { "ru": "Выберите статичное изображение PNG или JPEG со сторонами от 96 пикселей.", "uk": "Виберіть нерухоме зображення PNG або JPEG зі сторонами від 96 пікселів.", "en": "Choose a still PNG or JPEG at least 96 pixels wide and high." } },
  IMAGE_QR: { "domain": "recipe", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "На изображении найден QR-код", "uk": "На зображенні знайдено QR-код", "en": "Sclyp found a QR code in this picture" }, "note": { "ru": "Для Лавки выберите изображение без QR-кода.", "uk": "Для Крамниці виберіть зображення без QR-коду.", "en": "Choose a picture without a QR code for the shop." } },
  IMAGE_SIZE: { "domain": "recipe", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Изображение слишком большое", "uk": "Зображення завелике", "en": "This image is too large" }, "note": { "ru": "Уменьшите файл до 6 МБ, разрешение до 6 Мп и каждую сторону до 4096 пикселей.", "uk": "Зменште файл до 6 МБ, роздільність до 6 Мп і кожну сторону до 4096 пікселів.", "en": "Use at most 6 MB and 6 megapixels, with each side at most 4096 pixels." } },
  RECIPE_CONFIRMED_NEEDS_QUOTE: { "domain": "recipe", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Это правило вы уже утвердили", "uk": "Це правило ви вже затвердили", "en": "You have already confirmed this rule" }, "note": { "ru": "Чтобы изменить его, напишите об этом агенту.", "uk": "Щоб змінити його, напишіть про це агенту.", "en": "To change it, tell the agent so." } },
  RECIPE_CONFIRM_NEEDS_QUOTE: { "domain": "recipe", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Правило можно утвердить только вашими словами", "uk": "Правило можна затвердити лише вашими словами", "en": "A rule can be confirmed only in your own words" }, "note": { "ru": "Напишите агенту, что вы его принимаете.", "uk": "Напишіть агенту, що ви його приймаєте.", "en": "Tell the agent that you accept it." } },
  RECIPE_ITEM_CONFLICT: { "domain": "recipe", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Этот пункт рецепта уже изменили", "uk": "Цей пункт рецепта вже змінили", "en": "This item of the recipe was changed by someone else" }, "note": { "ru": "Откройте рецепт заново и повторите правку.", "uk": "Відкрийте рецепт знову й повторіть правку.", "en": "Open the recipe again and repeat the edit." } },
  RECIPE_REVISION_CONFLICT: { "domain": "recipe", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Рецепт изменился, пока вы его правили", "uk": "Рецепт змінився, поки ви його редагували", "en": "The recipe changed while you were editing it" }, "note": { "ru": "Откройте его заново и повторите правку.", "uk": "Відкрийте його знову й повторіть правку.", "en": "Open it again and repeat the edit." } },
  RECIPE_SUPERSEDE_REQUIRED: { "domain": "recipe", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Утверждённое правило нельзя переписать", "uk": "Затверджене правило не можна переписати", "en": "A confirmed rule cannot be rewritten" }, "note": { "ru": "Добавьте новое правило вместо прежнего.", "uk": "Додайте нове правило замість попереднього.", "en": "Add a new rule that replaces it." } },
  SHOP_ACCESS: { "domain": "recipe", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Для просмотра Лавки нужен действующий доступ", "uk": "Для перегляду Крамниці потрібен чинний доступ", "en": "Browsing the shop requires active access" }, "note": { "ru": "Проверьте доступ в разделе «Аккаунт».", "uk": "Перевірте доступ у розділі «Обліковий запис».", "en": "Check your access on the account page." } },
  SHOP_BUSY: { "domain": "recipe", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Лавка сейчас занята", "uk": "Крамниця зараз зайнята", "en": "The shop is busy" }, "note": { "ru": "Дождитесь завершения текущего запроса.", "uk": "Дочекайтеся завершення поточного запиту.", "en": "Wait for the current request to finish." } },
  SHOP_CONFLICT: { "domain": "recipe", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Публикация в Лавке изменилась", "uk": "Публікація в Крамниці змінилася", "en": "The shop listing changed" }, "note": { "ru": "Обновите карточку и проверьте новую версию перед сохранением.", "uk": "Оновіть картку та перевірте нову версію перед збереженням.", "en": "Refresh the card and review the new version before saving." } },
  SHOP_FORBIDDEN: { "domain": "recipe", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Это действие с рецептом недоступно", "uk": "Ця дія з рецептом недоступна", "en": "This action is unavailable for the recipe" }, "note": { "ru": "Откройте карточку рецепта и проверьте доступные действия.", "uk": "Відкрийте картку рецепта та перевірте доступні дії.", "en": "Open the recipe card to see which actions are available." } },
  SHOP_HANDLE_TAKEN: { "domain": "recipe", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Это имя автора уже занято", "uk": "Це ім’я автора вже зайнято", "en": "This creator name is already taken" }, "note": { "ru": "Выберите другое имя в профиле Лавки.", "uk": "Виберіть інше ім’я в профілі Крамниці.", "en": "Choose a different name in your shop profile." } },
  SHOP_INVALID: { "domain": "recipe", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Лавка не приняла данные рецепта", "uk": "Крамниця не прийняла дані рецепта", "en": "The shop could not accept the recipe details" }, "note": { "ru": "Проверьте заполненные поля, изображение и сам рецепт.", "uk": "Перевірте заповнені поля, зображення й сам рецепт.", "en": "Check the form, image and recipe." } },
  SHOP_LIMIT: { "domain": "recipe", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Достигнут лимит Лавки", "uk": "Досягнуто ліміту Крамниці", "en": "You reached a shop limit" }, "note": { "ru": "Проверьте свои публикации и попробуйте позже.", "uk": "Перевірте свої публікації та спробуйте пізніше.", "en": "Check your published recipes and try again later." } },
  SHOP_NOT_FOUND: { "domain": "recipe", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Рецепт скрыт или ссылка устарела", "uk": "Рецепт приховано або посилання застаріло", "en": "The recipe is hidden or the link has expired" }, "note": { "ru": "Поищите рецепт по названию или имени автора.", "uk": "Пошукайте рецепт за назвою або іменем автора.", "en": "Search the shop by title or creator." } },
  SHOP_PAYMENT_REQUIRED: { "domain": "recipe", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Для добавления и публикации рецептов нужна платная подписка", "uk": "Для додавання та публікації рецептів потрібна платна підписка", "en": "Adding and publishing recipes requires a paid subscription" }, "note": { "ru": "В пробный период можно просматривать каталог и описания рецептов.", "uk": "Під час пробного періоду можна переглядати каталог і описи рецептів.", "en": "During your trial, you can browse the catalog and read recipe descriptions." } },
  SHOP_SESSION: { "domain": "recipe", "class": "account", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сеанс Лавки завершён", "uk": "Сеанс Крамниці завершено", "en": "Your shop session ended" }, "note": { "ru": "Войдите в Sclyp и снова откройте Лавку.", "uk": "Увійдіть у Sclyp і знову відкрийте Крамницю.", "en": "Sign in to Sclyp and open the shop again." } },
  SHOP_TIMEOUT: { "domain": "recipe", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Лавка не успела ответить", "uk": "Крамниця не встигла відповісти", "en": "The shop took too long to respond" }, "note": { "ru": "Проверьте, сохранились ли изменения, прежде чем повторять действие.", "uk": "Перевірте, чи збереглися зміни, перш ніж повторювати дію.", "en": "Check whether your changes were saved before trying again." } },
  SHOP_UNAVAILABLE: { "domain": "recipe", "class": "offline", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Лавка временно недоступна", "uk": "Крамниця тимчасово недоступна", "en": "The shop is temporarily unavailable" }, "note": { "ru": "Проверьте подключение к интернету и откройте Лавку позже.", "uk": "Перевірте з’єднання з інтернетом і відкрийте Крамницю пізніше.", "en": "Check your connection and open the shop later." } },
  MICROPHONE_PERMISSION_REQUIRED: { "domain": "recording", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Нет доступа к микрофону", "uk": "Немає доступу до мікрофона", "en": "Sclyp has no access to the microphone" }, "note": { "ru": "Разрешите его для Sclyp в настройках системы.", "uk": "Дозвольте його для Sclyp у налаштуваннях системи.", "en": "Allow it for Sclyp in the system settings." } },
  RECORDING_ADMISSION_FAILED: { "domain": "recording", "class": "internal", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["restart_app"], "text": { "ru": "Sclyp не может начать запись", "uk": "Sclyp не може почати запис", "en": "Sclyp cannot start a recording" }, "note": { "ru": "Произошла внутренняя ошибка. Перезапустите Sclyp и начните запись ещё раз.", "uk": "Сталася внутрішня помилка. Перезапустіть Sclyp і почніть запис ще раз.", "en": "An internal error occurred. Restart Sclyp, then start the recording again." } },
  RECORDING_AREA_INVALID: { "domain": "recording", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Область записи слишком мала или выходит за границы экрана", "uk": "Область запису надто мала або виходить за межі екрана", "en": "The recording area is too small or outside the display" }, "note": { "ru": "Выберите область заново.", "uk": "Виберіть область знову.", "en": "Select the area again." } },
  RECORDING_AUDIO_LOST: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Пропал источник звука", "uk": "Зникло джерело звуку", "en": "Audio input lost" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_CAMERA_UNCONFIRMED: { "domain": "recording", "class": "degraded", "severity": "degraded", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Видео сохранено без камеры", "uk": "Відео збережено без камери", "en": "Video saved without the camera" }, "note": { "ru": "Если камера успела что-то записать, это можно сохранить на странице «Аккаунт».", "uk": "Якщо камера встигла щось записати, це можна зберегти на сторінці «Акаунт».", "en": "If the camera recorded something, you can save it on the Account page." } },
  RECORDING_CAPTURE_FAILED: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось подтвердить сохранение записи", "uk": "Не вдалося підтвердити збереження запису", "en": "Sclyp could not confirm that the recording was saved" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_CONSENT_UNAVAILABLE: { "domain": "recording", "class": "internal", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось показать запрос записи", "uk": "Не вдалося показати запит на запис", "en": "Sclyp cannot show the recording request" }, "note": { "ru": "Откройте Sclyp и повторите попытку.", "uk": "Відкрийте Sclyp і спробуйте ще раз.", "en": "Open Sclyp and try again." } },
  RECORDING_CONTROLS_HIDDEN: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось показать рамку и управление записью", "uk": "Не вдалося показати рамку та керування записом", "en": "Could not show the recording frame and controls" }, "note": { "ru": "Повторите запуск записи.", "uk": "Повторіть запуск запису.", "en": "Start the recording again." } },
  RECORDING_CONTROLS_LOADING: { "domain": "recording", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Панель записи ещё загружается", "uk": "Панель запису ще завантажується", "en": "Recording controls are still loading" }, "note": { "ru": "Повторите запуск через секунду.", "uk": "Повторіть запуск за секунду.", "en": "Try again in a second." } },
  RECORDING_CONTROLS_STOPPED: { "domain": "recording", "class": "internal", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["restart_app"], "text": { "ru": "Панель записи перестала работать", "uk": "Панель запису перестала працювати", "en": "The recording controls stopped working" }, "note": { "ru": "Перезапустите Sclyp и начните запись ещё раз.", "uk": "Перезапустіть Sclyp і почніть запис ще раз.", "en": "Restart Sclyp, then start the recording again." } },
  RECORDING_CONTROLS_UNAVAILABLE: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Панель записи не отвечает", "uk": "Панель запису не відповідає", "en": "Recording controls are unavailable" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_DEVICE_LOST: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Видеокарта недоступна", "uk": "Відеокарта недоступна", "en": "Graphics device lost" }, "note": { "ru": "Проверьте папку записи. Файл может быть незавершённым.", "uk": "Перевірте папку запису. Файл може бути незавершеним.", "en": "Check the recording folder. The file may be incomplete." } },
  RECORDING_DISK_LOW: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "На диске мало места", "uk": "На диску мало місця", "en": "Low disk space" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_DISPLAY_LOST: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Экран отключён", "uk": "Екран від’єднано", "en": "Display disconnected" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_EXPORT_BUSY: { "domain": "recording", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Идёт экспорт видео", "uk": "Триває експорт відео", "en": "A video export is in progress" }, "note": { "ru": "Завершите экспорт и снова откройте выбор источника.", "uk": "Завершіть експорт і знову відкрийте вибір джерела.", "en": "Finish the export and choose a source again." } },
  RECORDING_NOT_SUPPORTED: { "domain": "recording", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Запись видео недоступна в этой системе", "uk": "Запис відео недоступний у цій системі", "en": "Video recording is not available on this system" }, "note": { "ru": "Запишите видео на компьютере с Windows или macOS.", "uk": "Запишіть відео на комп'ютері з Windows або macOS.", "en": "Record the video on a computer with Windows or macOS." } },
  RECORDING_OUTPUT_OPEN: { "domain": "recording", "class": "in_use", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось открыть файл для записи", "uk": "Не вдалося відкрити файл для запису", "en": "Sclyp could not open the recording file" }, "note": { "ru": "Закройте файл в других приложениях и проверьте доступ к папке записи.", "uk": "Закрийте файл в інших програмах і перевірте доступ до папки запису.", "en": "Close the file in other apps and check access to the recording folder." } },
  RECORDING_PICKER_FAILED: { "domain": "recording", "class": "internal", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось выбрать источник записи", "uk": "Не вдалося вибрати джерело запису", "en": "Sclyp could not select a recording source" }, "note": { "ru": "Снова выберите источник в запросе записи.", "uk": "Знову виберіть джерело в запиті запису.", "en": "Choose a source again in the recording request." } },
  RECORDING_PICKER_TIMEOUT: { "domain": "recording", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Время выбора источника истекло", "uk": "Час вибору джерела минув", "en": "Source selection timed out" }, "note": { "ru": "Снова откройте выбор источника в запросе записи.", "uk": "Знову відкрийте вибір джерела в запиті запису.", "en": "Open the source picker again in the recording request." } },
  RECORDING_REQUEST_CLOSED: { "domain": "recording", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Этот запрос записи уже закрыт", "uk": "Цей запит на запис уже закрито", "en": "This recording request is no longer active" }, "note": { "ru": "Проверьте уведомления в Sclyp.", "uk": "Перевірте сповіщення в Sclyp.", "en": "Check notifications in Sclyp." } },
  RECORDING_REQUEST_EXPIRED: { "domain": "recording", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Время запуска запроса записи истекло", "uk": "Час запуску запиту запису минув", "en": "The prepared recording request expired" }, "note": { "ru": "Попросите агента создать новый запрос.", "uk": "Попросіть агента створити новий запит.", "en": "Ask the agent to prepare a new request." } },
  RECORDING_RESTART_REQUIRED: { "domain": "recording", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": ["restart_app"], "text": { "ru": "Новой записи мешает предыдущая", "uk": "Новому запису заважає попередній", "en": "The last recording is blocking a new one" }, "note": { "ru": "Предыдущая запись закончилась со сбоем. Перезапустите Sclyp и начните запись ещё раз.", "uk": "Попередній запис закінчився зі збоєм. Перезапустіть Sclyp і почніть запис ще раз.", "en": "The last recording ended with a fault. Restart Sclyp, then start the recording again." } },
  RECORDING_SOURCE_CHANGED: { "domain": "recording", "class": "conflict", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Файл записи изменился, пока создавался проект", "uk": "Файл запису змінився, поки створювався проєкт", "en": "The recording's file changed while the project was being made" }, "note": { "ru": "Не записывайте заново: исходный файл остался на диске. Откройте его в Sclyp.", "uk": "Не записуйте знову: вихідний файл залишився на диску. Відкрийте його в Sclyp.", "en": "Do not record again: the original file is still on the disk. Open it in Sclyp." } },
  RECORDING_SOURCE_CLOSED: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Окно закрыто", "uk": "Вікно закрито", "en": "Window closed" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_SOURCE_LOST: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Источник видео недоступен", "uk": "Джерело відео недоступне", "en": "Video source unavailable" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_SOURCE_MINIMIZED: { "domain": "recording", "class": "degraded", "severity": "degraded", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Окно свёрнуто или скрыто", "uk": "Вікно згорнуто або приховано", "en": "Window minimized or hidden" }, "note": { "ru": "Разверните окно, чтобы изображение обновлялось.", "uk": "Розгорніть вікно, щоб зображення оновлювалося.", "en": "Restore the window to keep the picture updating." } },
  RECORDING_START_TIMEOUT: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Запись не началась вовремя", "uk": "Запис не розпочався вчасно", "en": "Recording did not start in time" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_STOPPED_BY_SYSTEM: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Система остановила запись", "uk": "Система зупинила запис", "en": "The system stopped recording" }, "note": { "ru": "Проверьте результат записи перед новой попыткой.", "uk": "Перевірте результат запису перед новою спробою.", "en": "Check the recording result before trying again." } },
  RECORDING_UPDATE_BUSY: { "domain": "recording", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp готовится к обновлению", "uk": "Sclyp готується до оновлення", "en": "Sclyp is preparing an update" }, "note": { "ru": "Дождитесь завершения обновления.", "uk": "Дочекайтеся завершення оновлення.", "en": "Wait for the update to finish." } },
  SCREEN_RECORDING_PERMISSION_REQUIRED: { "domain": "recording", "class": "permission", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Нет разрешения на запись экрана", "uk": "Немає дозволу на запис екрана", "en": "Sclyp is not allowed to record the screen" }, "note": { "ru": "Разрешите её для Sclyp в настройках macOS и перезапустите Sclyp.", "uk": "Дозвольте його для Sclyp у параметрах macOS і перезапустіть Sclyp.", "en": "Allow it in the macOS settings and restart Sclyp." } },
  VOICEOVER_BUSY: { "domain": "recording", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Озвучка уже записывается", "uk": "Озвучення вже записується", "en": "A voiceover session is already active" }, "note": { "ru": "Завершите текущий дубль перед началом следующего.", "uk": "Завершіть поточний дубль перед початком наступного.", "en": "Finish the active take before starting another one." } },
  VOICEOVER_CANCELLED: { "domain": "recording", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Запись озвучки отменена", "uk": "Запис озвучення скасовано", "en": "Voiceover recording was cancelled" }, "note": { "ru": "Начните новый дубль, когда будете готовы.", "uk": "Почніть новий дубль, коли будете готові.", "en": "Start a new take when you are ready." } },
  VOICEOVER_CLOCK: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось синхронизировать озвучку с видео", "uk": "Не вдалося синхронізувати озвучення з відео", "en": "Sclyp could not sync the voiceover with the video" }, "note": { "ru": "Проверьте начало дубля на шкале времени перед новой записью.", "uk": "Перевірте початок дубля на шкалі часу перед новим записом.", "en": "Check where the take starts on the timeline before recording again." } },
  VOICEOVER_DEVICE_INVALID: { "domain": "recording", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось выбрать микрофон для озвучки", "uk": "Не вдалося вибрати мікрофон для озвучення", "en": "Sclyp could not select the voiceover microphone" }, "note": { "ru": "Заново выберите микрофон в настройках озвучки.", "uk": "Знову виберіть мікрофон у налаштуваннях озвучення.", "en": "Select the microphone again in voiceover settings." } },
  VOICEOVER_DEVICE_UNAVAILABLE: { "domain": "recording", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Выбранный микрофон недоступен", "uk": "Вибраний мікрофон недоступний", "en": "The selected microphone is unavailable" }, "note": { "ru": "Подключите микрофон или выберите другой в настройках озвучки.", "uk": "Підключіть мікрофон або виберіть інший у налаштуваннях озвучення.", "en": "Reconnect the microphone or select another one in voiceover settings." } },
  VOICEOVER_DISK: { "domain": "recording", "class": "disk_full", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Для озвучки мало места на диске", "uk": "Для озвучення замало місця на диску", "en": "There is too little space for a voiceover" }, "note": { "ru": "Освободите место на диске с проектом и проверьте последний дубль.", "uk": "Звільніть місце на диску з проєктом і перевірте останній дубль.", "en": "Free up space on the project drive and check the latest take." } },
  VOICEOVER_INVALID_ASSET: { "domain": "recording", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось добавить файл озвучки", "uk": "Не вдалося додати файл озвучення", "en": "Sclyp could not add the voiceover file" }, "note": { "ru": "Проверьте файл дубля в папке проекта и в медиатеке.", "uk": "Перевірте файл дубля в папці проєкту та медіатеці.", "en": "Check the take in the project folder and media library." } },
  VOICEOVER_INVALID_PCM: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось прочитать звук с микрофона", "uk": "Не вдалося прочитати звук із мікрофона", "en": "Sclyp could not read the microphone audio" }, "note": { "ru": "Проверьте настройки микрофона и прослушайте сохранённую часть дубля, если она есть.", "uk": "Перевірте налаштування мікрофона й прослухайте збережену частину дубля, якщо вона є.", "en": "Check the microphone settings and listen to any saved part of the take." } },
  VOICEOVER_MICROPHONE_STALLED: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Микрофон перестал передавать звук", "uk": "Мікрофон перестав передавати звук", "en": "The microphone stopped sending audio" }, "note": { "ru": "Проверьте микрофон и прослушайте сохранённую часть дубля, если она есть.", "uk": "Перевірте мікрофон і прослухайте збережену частину дубля, якщо вона є.", "en": "Check the microphone and listen to any saved part of the take." } },
  VOICEOVER_NOT_READY: { "domain": "recording", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Микрофон ещё не готов к записи", "uk": "Мікрофон ще не готовий до запису", "en": "The microphone is still getting ready" }, "note": { "ru": "Дождитесь сигнала микрофона и окончания отсчёта.", "uk": "Дочекайтеся сигналу мікрофона та завершення відліку.", "en": "Wait for the microphone signal and the end of the countdown." } },
  VOICEOVER_PROJECT: { "domain": "recording", "class": "not_found", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проект для озвучки недоступен", "uk": "Проєкт для озвучення недоступний", "en": "The voiceover project is unavailable" }, "note": { "ru": "Откройте нужный проект и проверьте доступ к его папке.", "uk": "Відкрийте потрібний проєкт і перевірте доступ до його папки.", "en": "Open the intended project and check access to its folder." } },
  VOICEOVER_QUEUE_FULL: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp не успел записать весь звук", "uk": "Sclyp не встиг записати весь звук", "en": "Sclyp could not keep up with the microphone" }, "note": { "ru": "Прослушайте сохранённую часть дубля и закройте лишние приложения перед новой записью.", "uk": "Прослухайте збережену частину дубля й закрийте зайві програми перед новим записом.", "en": "Review any saved audio and close unused apps before another take." } },
  VOICEOVER_REJECTED: { "domain": "recording", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось поместить дубль на дорожку", "uk": "Не вдалося розмістити дубль на доріжці", "en": "Sclyp could not place the take on the track" }, "note": { "ru": "Проверьте блокировку дорожки и найдите дубль в медиатеке или папке проекта.", "uk": "Перевірте блокування доріжки й знайдіть дубль у медіатеці або папці проєкту.", "en": "Check the track lock and look for the take in the library or project folder." } },
  VOICEOVER_SESSION: { "domain": "recording", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сеанс озвучки изменился", "uk": "Сеанс озвучення змінився", "en": "The voiceover session changed" }, "note": { "ru": "Проверьте, какой дубль открыт в редакторе.", "uk": "Перевірте, який дубль відкрито в редакторі.", "en": "Check the current take in the editor." } },
  VOICEOVER_STALE: { "domain": "recording", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Место для озвучки изменилось", "uk": "Місце для озвучення змінилося", "en": "The position for the voiceover changed" }, "note": { "ru": "Найдите дубль в медиатеке или в папке проекта и выберите свободное место на дорожке.", "uk": "Знайдіть дубль у медіатеці або в папці проєкту й виберіть вільне місце на доріжці.", "en": "Find the take in the library or project folder and choose an open position on the track." } },
  VOICEOVER_TOO_SHORT: { "domain": "recording", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Дубль слишком короткий", "uk": "Дубль закороткий", "en": "The take is too short" }, "note": { "ru": "Оставьте на дорожке и запишите хотя бы 0,1 секунды звука.", "uk": "Залиште на доріжці й запишіть щонайменше 0,1 секунди звуку.", "en": "Leave room on the track and record at least 0.1 seconds of audio." } },
  VOICEOVER_UNAVAILABLE: { "domain": "recording", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Озвучка недоступна в этой сборке", "uk": "Озвучення недоступне в цій збірці", "en": "Voiceover is unavailable in this build" }, "note": { "ru": "Запишите звук отдельно и добавьте его в медиатеку проекта.", "uk": "Запишіть звук окремо та додайте його до медіатеки проєкту.", "en": "Record the audio separately and add it to the project library." } },
  VOICEOVER_WRITE: { "domain": "recording", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось сохранить озвучку", "uk": "Не вдалося зберегти озвучення", "en": "Sclyp could not save the voiceover" }, "note": { "ru": "Проверьте свободное место и доступ к папке проекта. Сохраните найденную часть дубля.", "uk": "Перевірте вільне місце й доступ до папки проєкту. Збережіть знайдену частину дубля.", "en": "Check free space and access to the project folder. Keep any partial take." } },
  AUTOSTART_DISABLE_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось отключить автозапуск", "uk": "Не вдалося вимкнути автозапуск", "en": "Could not disable launch at startup" }, "note": { "ru": "Отключите Sclyp в системном списке автозапуска.", "uk": "Вимкніть Sclyp у системному списку автозапуску.", "en": "Turn Sclyp off in the system list of startup apps." } },
  AUTOSTART_ENABLE_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось включить автозапуск", "uk": "Не вдалося ввімкнути автозапуск", "en": "Could not enable launch at startup" }, "note": { "ru": "Проверьте, разрешает ли система автозапуск, и повторите.", "uk": "Перевірте, чи дозволяє система автозапуск, і повторіть.", "en": "Check that the system allows apps to launch at startup, then try again." } },
  CHECKOUT_OPEN_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось открыть страницу оплаты", "uk": "Не вдалося відкрити сторінку оплати", "en": "Could not open checkout" }, "note": { "ru": "Проверьте браузер по умолчанию.", "uk": "Перевірте браузер за замовчуванням.", "en": "Check the default browser." } },
  EDITOR_ASSET_REIMPORT_REQUIRED: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Загрузите пользовательский шрифт или элемент заново в настройках редактора", "uk": "Завантажте власний шрифт або елемент знову в налаштуваннях редактора", "en": "Import your custom font or element again in Editor settings" }, "note": { "ru": "Исходный файл недоступен.", "uk": "Вихідний файл недоступний.", "en": "The original file is unavailable." } },
  PORTAL_OPEN_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось открыть управление подпиской", "uk": "Не вдалося відкрити керування підпискою", "en": "Could not open subscription management" }, "note": { "ru": "Проверьте браузер по умолчанию.", "uk": "Перевірте браузер за замовчуванням.", "en": "Check the default browser." } },
  SETTINGS_CAPTURE_FORMAT_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите PNG, JPEG или WebP", "uk": "Виберіть PNG, JPEG або WebP", "en": "Choose PNG, JPEG, or WebP" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_CAPTURE_OUTPUT_OFF: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Включите копирование или сохранение снимка", "uk": "Увімкніть копіювання або збереження знімка", "en": "Enable copying or saving captures" }, "note": { "ru": "Иначе готовый снимок некуда деть.", "uk": "Інакше готовий знімок нікуди подіти.", "en": "Otherwise a finished capture has nowhere to go." } },
  SETTINGS_CAPTURE_QUALITY_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Качество снимка должно быть от 1 до 100", "uk": "Якість знімка має бути від 1 до 100", "en": "Capture quality must be between 1 and 100" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_CAPTURE_SOUND_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите доступный звук снимка", "uk": "Виберіть доступний звук знімка", "en": "Choose an available screenshot sound" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_CAPTURE_VOLUME_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Громкость звука снимка должна быть от 0 до 100", "uk": "Гучність звуку знімка має бути від 0 до 100", "en": "Screenshot sound volume must be between 0 and 100" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_EDITOR_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Проверьте стили редактора и выбранные инструменты", "uk": "Перевірте стилі редактора та вибрані інструменти", "en": "Check the editor styles and selected tools" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_LANGUAGE_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите язык интерфейса", "uk": "Виберіть мову інтерфейсу", "en": "Choose an interface language" }, "note": { "ru": "Остальные настройки не изменились.", "uk": "Решта налаштувань не змінилася.", "en": "The other settings did not change." } },
  SETTINGS_OCR_ALPHABET_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите автоматический, латинский или кириллический алфавит OCR", "uk": "Виберіть автоматичну, латинську або кириличну абетку OCR", "en": "Choose automatic, Latin, or Cyrillic OCR alphabet" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_QUICK_ACTIONS_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите от одной до шести разных быстрых команд", "uk": "Виберіть від однієї до шести різних швидких команд", "en": "Choose between one and six unique quick actions" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_RENDER_PAGES_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Параллельный рендер графики: от 1 до 12 страниц или авто", "uk": "Паралельний рендер графіки: від 1 до 12 сторінок або авто", "en": "Parallel graphics rendering: 1 to 12 pages, or automatic" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_SAVE_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось сохранить настройки", "uk": "Не вдалося зберегти налаштування", "en": "The settings could not be saved" }, "note": { "ru": "Повторите попытку.", "uk": "Спробуйте ще раз.", "en": "Try again." } },
  SETTINGS_TELEPROMPTER_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Проверьте настройки телепромптера", "uk": "Перевірте налаштування телесуфлера", "en": "Check the teleprompter settings" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SETTINGS_THEME_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Выберите тему интерфейса", "uk": "Виберіть тему інтерфейсу", "en": "Choose an interface theme" }, "note": { "ru": "Остальные настройки не изменились.", "uk": "Решта налаштувань не змінилася.", "en": "The other settings did not change." } },
  SETTINGS_TRAY_FAILED: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Настройки сохранены, но меню Sclyp не обновилось", "uk": "Налаштування збережено, але меню Sclyp не оновилося", "en": "Settings were saved, but the Sclyp menu did not update" }, "note": { "ru": "Перезапустите Sclyp.", "uk": "Перезапустіть Sclyp.", "en": "Restart Sclyp." } },
  SETTINGS_VIDEO_INVALID: { "domain": "settings", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Проверьте настройки видеозаписи", "uk": "Перевірте налаштування відеозапису", "en": "Check the video recording settings" }, "note": { "ru": "Настройки не сохранены.", "uk": "Налаштування не збережено.", "en": "The settings were not saved." } },
  SHORTCUTS_UNAVAILABLE: { "domain": "settings", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Не удалось включить горячие клавиши", "uk": "Не вдалося ввімкнути гарячі клавіші", "en": "Could not enable global shortcuts" }, "note": { "ru": "Повторите попытку или перезапустите Sclyp.", "uk": "Спробуйте ще раз або перезапустіть Sclyp.", "en": "Try again or restart Sclyp." } },
  SHORTCUT_DUPLICATE: { "domain": "settings", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "text": { "ru": "Для действий нужны разные горячие клавиши", "uk": "Для дій потрібні різні гарячі клавіші", "en": "Each action needs a different shortcut" }, "note": { "ru": "Выберите сочетание, которое ещё не занято другим действием.", "uk": "Виберіть комбінацію, яку ще не зайнято іншою дією.", "en": "Choose a shortcut that no other action uses." } },
  SHORTCUT_TAKEN: { "domain": "settings", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "not_done", "actions": [], "params": { "shortcut": "name" }, "text": { "ru": "«{shortcut}» может быть занято системой или другой программой", "uk": "Комбінація «{shortcut}» може бути зайнята системою або іншою програмою", "en": "The system or another app may be using “{shortcut}”" }, "note": { "ru": "Выберите другое сочетание.", "uk": "Виберіть іншу комбінацію.", "en": "Choose another shortcut." } },
  SHORTCUT_UNSUPPORTED: { "domain": "settings", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Это сочетание не поддерживается", "uk": "Ця комбінація не підтримується", "en": "This shortcut isn't supported" }, "note": { "ru": "Выберите другое сочетание.", "uk": "Виберіть іншу комбінацію.", "en": "Choose another shortcut." } },
  AUDIO_DECODE_FAILED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["relink", "mute_clip"], "text": { "ru": "Не удалось прочитать звук из файла", "uk": "Не вдалося прочитати звук із файлу", "en": "Could not read the sound of a file" }, "note": { "ru": "Остальной звук работает. Замените этот файл или выключите его звук.", "uk": "Решта звуку працює. Замініть цей файл або вимкніть його звук.", "en": "All other sound works. Replace the file or mute it." } },
  AUDIO_EFFECT_BYPASSED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "effect", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["remove_audio_filter", "revert_edit"], "text": { "ru": "Клип звучит без одного эффекта", "uk": "Кліп звучить без одного ефекту", "en": "A clip plays without one of its effects" }, "note": { "ru": "Измените настройки эффекта или уберите его.", "uk": "Змініть налаштування ефекту або приберіть його.", "en": "Change the settings of the effect or remove it." } },
  AUDIO_ENGINE_RESTARTED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Звук предпросмотра перезапущен", "uk": "Звук попереднього перегляду перезапущено", "en": "Preview sound restarted" }, "note": { "ru": "Монтаж и экспорт работают. Если звук снова пропадёт, отправьте отчёт.", "uk": "Монтаж і експорт працюють. Якщо звук знову зникне, надішліть звіт.", "en": "Editing and export still work. Send a report if sound drops out again." } },
  AUDIO_ENGINE_UNAVAILABLE: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["restart_sound", "send_report"], "text": { "ru": "Звук предпросмотра недоступен", "uk": "Звук попереднього перегляду недоступний", "en": "Preview sound is unavailable" }, "note": { "ru": "Нажмите «Перезапустить звук». Монтаж и экспорт работают.", "uk": "Натисніть «Перезапустити звук». Монтаж і експорт працюють.", "en": "Choose Restart sound. Editing and export still work." } },
  AUDIO_EXPORT_SOURCE_SLOW: { "domain": "sound", "class": "degraded", "severity": "failed", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "При экспорте один файл не успел отдать звук", "uk": "Під час експорту один файл не встиг віддати звук", "en": "During the export one file did not deliver its sound in time" }, "note": { "ru": "Проверьте диск, на котором лежит этот файл, или скопируйте файл на другой диск. Затем запустите экспорт снова.", "uk": "Перевірте диск, на якому лежить цей файл, або скопіюйте файл на інший диск. Потім запустіть експорт знову.", "en": "Check the disk that holds this file, or copy the file to another disk. Then start the export again." } },
  AUDIO_INTERNAL_NONFINITE: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["relink", "send_report"], "text": { "ru": "Звук одного клипа испорчен и отключён", "uk": "Звук одного кліпу пошкоджено й вимкнено", "en": "The sound of one clip is broken and was left out" }, "note": { "ru": "Остальной звук работает. Замените файл этого клипа или отправьте отчёт.", "uk": "Решта звуку працює. Замініть файл цього кліпу або надішліть звіт.", "en": "All other sound works. Replace the file of that clip or send a report." } },
  AUDIO_INTERNAL_PANIC: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Sclyp не смог обработать звук одного клипа", "uk": "Sclyp не зміг обробити звук одного кліпу", "en": "Sclyp could not process the sound of one clip" }, "note": { "ru": "Остальной звук работает. Отправьте отчёт в поддержку.", "uk": "Решта звуку працює. Надішліть звіт у підтримку.", "en": "All other sound works. Send a report to support." } },
  AUDIO_OUTPUT_NO_DEVICE: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_sound"], "text": { "ru": "Компьютер не нашёл устройство для звука", "uk": "Комп’ютер не знайшов пристрій для звуку", "en": "The computer has no sound output" }, "note": { "ru": "Подключите колонки или наушники. Видео и монтаж работают.", "uk": "Підключіть колонки або навушники. Відео й монтаж працюють.", "en": "Connect speakers or headphones. The video and the editing work." } },
  AUDIO_OUTPUT_SUSPENDED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["resume_sound"], "text": { "ru": "Система приостановила звук", "uk": "Система призупинила звук", "en": "The system has paused the sound" }, "note": { "ru": "Нажмите «Включить звук».", "uk": "Натисніть «Увімкнути звук».", "en": "Choose Resume sound." } },
  AUDIO_PLAN_CLIP_FAILED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "document", "retry": "after_action", "outcome": "unknown", "actions": ["show_clip", "revert_edit"], "params": { "stage": "enum:audioStage" }, "text": { "ru": "Один клип играет без звука", "uk": "Один кліп грає без звуку", "en": "One clip plays without sound" }, "note": { "ru": "Остальной звук работает. Посмотрите этот клип.", "uk": "Решта звуку працює. Перегляньте цей кліп.", "en": "All other sound works. Look at that clip." } },
  AUDIO_PLAN_FAILED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["restart_sound", "revert_edit", "send_report"], "text": { "ru": "Звук не обновился после правки", "uk": "Звук не оновився після правки", "en": "The sound did not follow the last edit" }, "note": { "ru": "Правка сохранена, но звучит прежний вариант. Следующая правка обновит звук.", "uk": "Правку збережено, але звучить попередній варіант. Наступна правка оновить звук.", "en": "The edit is kept, but you hear the sound from before it. The next edit updates the sound." } },
  AUDIO_READER_TIMEOUT: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "timing", "retry": "after_action", "outcome": "done", "actions": ["retry", "relink"], "text": { "ru": "Файл не отдал звук вовремя", "uk": "Файл не віддав звук вчасно", "en": "A file did not deliver its sound in time" }, "note": { "ru": "Остальной звук работает. Нажмите «Повторить» или проверьте диск.", "uk": "Решта звуку працює. Натисніть «Повторити» або перевірте диск.", "en": "All other sound works. Choose Retry or check the disk." } },
  AUDIO_SOURCE_NOT_ADMITTED: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink", "mute_clip"], "text": { "ru": "Нет доступа к звуку одного файла", "uk": "Немає доступу до звуку одного файлу", "en": "No access to the sound of one file" }, "note": { "ru": "Остальной звук работает. Выберите этот файл заново или выключите его звук.", "uk": "Решта звуку працює. Виберіть цей файл заново або вимкніть його звук.", "en": "All other sound works. Choose the file again or mute it." } },
  AUDIO_SOURCE_SLOW: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "asset", "evidence": "timing", "retry": "no", "outcome": "done", "actions": ["retry", "rebuild_proxy"], "params": { "lateMs": "count" }, "text": { "ru": "Звук одного файла загружается слишком медленно", "uk": "Звук одного файлу завантажується надто повільно", "en": "The sound of one file is loading too slowly" }, "note": { "ru": "Звук этого клипа догонит, когда файл прочитается. Если нет, проверьте диск с этим файлом.", "uk": "Звук цього кліпу наздожене, коли файл прочитається. Якщо ні, перевірте диск із цим файлом.", "en": "The sound of the clip joins once the file is read. If it does not, check the disk with that file." } },
  AUDIO_SOURCE_TOO_LARGE: { "domain": "sound", "class": "degraded", "severity": "failed", "scope": "asset", "evidence": "engine", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Для звука одного файла нужно слишком много памяти", "uk": "Для звуку одного файлу потрібно забагато пам'яті", "en": "The sound of one file needs too much memory" }, "note": { "ru": "Сохраните звук этого файла в WAV или M4A и замените файл. Затем запустите экспорт снова.", "uk": "Збережіть звук цього файлу у WAV або M4A й замініть файл. Потім запустіть експорт знову.", "en": "Save the sound of this file as WAV or M4A and replace the file. Then start the export again." } },
  AUDIO_VOICE_LIMIT: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["mute_clip"], "text": { "ru": "Одновременно звучит слишком много клипов", "uk": "Одночасно звучить забагато кліпів", "en": "Too many clips sound at once" }, "note": { "ru": "При просмотре часть из них молчит. В готовом видео прозвучат все.", "uk": "Під час перегляду частина з них мовчить. У готовому відео прозвучать усі.", "en": "Some are silent in the preview. The finished video plays them all." } },
  SOUND_GAP: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "params": { "cause": "enum:soundGap", "gapMs": "count" }, "text": { "ru": "Звук прервался", "uk": "Звук перервався", "en": "The sound broke off" }, "note": { "ru": "Компьютер не успел подготовить звук. Он вернётся сам. На экспорт это не влияет.", "uk": "Комп’ютер не встиг підготувати звук. Він повернеться сам. На експорт це не впливає.", "en": "The computer did not prepare the sound in time. It comes back by itself. The export is not affected." } },
  SOUND_LATE: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "clip", "evidence": "timing", "retry": "no", "outcome": "done", "actions": [], "text": { "ru": "Звук запаздывает", "uk": "Звук запізнюється", "en": "The sound is late" }, "note": { "ru": "Видео уже играет. Если звук не появится за пару секунд, Sclyp сообщит об этом. На экспорт это не влияет.", "uk": "Відео вже грає. Якщо звук не з’явиться за кілька секунд, Sclyp про це повідомить. На експорт це не впливає.", "en": "The video is already playing. If the sound does not join within a few seconds, Sclyp says so. The export is not affected." } },
  SOUND_LIBRARY_NOT_CHOSEN: { "domain": "sound", "class": "not_found", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Папка со звуками не выбрана", "uk": "Папку зі звуками не вибрано", "en": "No sound folder is chosen" }, "note": { "ru": "Выберите её в библиотеке звуков.", "uk": "Виберіть її в бібліотеці звуків.", "en": "Choose one in the sound library." } },
  SOUND_UNAVAILABLE: { "domain": "sound", "class": "degraded", "severity": "degraded", "scope": "subsystem", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["restart_sound", "send_report"], "text": { "ru": "Звук не запустился", "uk": "Звук не запустився", "en": "The sound did not start" }, "note": { "ru": "Нажмите «Перезапустить звук». Видео и монтаж работают.", "uk": "Натисніть «Перезапустити звук». Відео й монтаж працюють.", "en": "Choose Restart sound. The video and the editing work." } },
  SOURCE_CHANGED: { "domain": "sound", "class": "conflict", "severity": "refused", "scope": "asset", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["relink"], "text": { "ru": "Исходный файл изменился или недоступен", "uk": "Вихідний файл змінився або недоступний", "en": "The source file changed or is not available" }, "note": { "ru": "Выберите его заново и повторите.", "uk": "Виберіть його знову й повторіть.", "en": "Choose it again and retry." } },
  MESSAGE_EMPTY: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сообщение пустое", "uk": "Повідомлення порожнє", "en": "The message is empty" }, "note": { "ru": "Опишите, что случилось.", "uk": "Опишіть, що сталося.", "en": "Describe what happened." } },
  MESSAGE_TOO_LONG: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сообщение слишком длинное", "uk": "Повідомлення задовге", "en": "The message is too long" }, "note": { "ru": "Сократите его и отправьте снова.", "uk": "Скоротіть його й надішліть знову.", "en": "Shorten it and send it again." } },
  PREVIEW_ACCOUNT_CHANGED: { "domain": "support", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Аккаунт сменился, пока вы писали", "uk": "Акаунт змінився, поки ви писали", "en": "The account changed while you were writing" }, "note": { "ru": "Проверьте, кто вошёл, и отправьте сообщение заново.", "uk": "Перевірте, хто увійшов, і надішліть повідомлення знову.", "en": "Check who is signed in and send the message again." } },
  PREVIEW_EXPIRED: { "domain": "support", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Проверка сообщения устарела", "uk": "Перевірка повідомлення застаріла", "en": "The review of your message has expired" }, "note": { "ru": "Откройте её заново.", "uk": "Відкрийте її знову.", "en": "Open it again." } },
  QUOTA_EXCEEDED: { "domain": "support", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Дневной лимит обращений исчерпан", "uk": "Денний ліміт звернень вичерпано", "en": "The daily limit of requests is reached" }, "note": { "ru": "Попробуйте завтра.", "uk": "Спробуйте завтра.", "en": "Try again tomorrow." } },
  SCREENSHOT_INVALID: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось прочитать снимок", "uk": "Не вдалося прочитати знімок", "en": "Could not read the screenshot" }, "note": { "ru": "Выберите PNG, JPEG или WebP.", "uk": "Виберіть PNG, JPEG або WebP.", "en": "Choose a PNG, JPEG or WebP image." } },
  SCREENSHOT_LIMIT: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "К сообщению можно прикрепить не больше двух снимков", "uk": "До повідомлення можна прикріпити не більше двох знімків", "en": "A message can carry at most two screenshots" }, "note": { "ru": "Уберите лишний снимок.", "uk": "Приберіть зайвий знімок.", "en": "Remove one of them." } },
  SCREENSHOT_QUOTA: { "domain": "support", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Лимит снимков на сегодня исчерпан", "uk": "Ліміт знімків на сьогодні вичерпано", "en": "The screenshot limit for today is reached" }, "note": { "ru": "Уберите снимки, чтобы отправить текст сейчас.", "uk": "Приберіть знімки, щоб надіслати текст зараз.", "en": "Remove the images to send the text now." } },
  SCREENSHOT_TOO_LARGE: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Снимок слишком большой", "uk": "Знімок завеликий", "en": "The screenshot is too large" }, "note": { "ru": "Выберите снимок до 16 МБ, 40 мегапикселей и 8192 пикселей по стороне.", "uk": "Виберіть знімок до 16 МБ, 40 мегапікселів і 8192 пікселів з кожного боку.", "en": "Choose one up to 16 MB, 40 megapixels and 8192 pixels on each side." } },
  SUPPORT_BUSY: { "domain": "support", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "same_request", "outcome": "not_done", "actions": [], "text": { "ru": "Поддержка сейчас не может принять сообщение", "uk": "Підтримка зараз не може прийняти повідомлення", "en": "Support cannot take the message right now" }, "note": { "ru": "Этот запрос не отправлен. Попробуйте ещё раз через несколько минут.", "uk": "Цей запит не надіслано. Спробуйте ще раз за кілька хвилин.", "en": "This request was not sent. Try again in a few minutes." } },
  SUPPORT_OFFLINE: { "domain": "support", "class": "offline", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось связаться с поддержкой", "uk": "Не вдалося зв’язатися з підтримкою", "en": "Could not reach support" }, "note": { "ru": "Сообщение могло дойти. Проверьте подключение и переписку с поддержкой. Если его там нет, отправьте снова, не меняя текст.", "uk": "Повідомлення могло дійти. Перевірте підключення й листування з підтримкою. Якщо його там немає, надішліть знову, не змінюючи текст.", "en": "The message may have arrived. Check your connection and the conversation with support. If it is not there, send it again without changing the text." } },
  SUPPORT_QUOTA: { "domain": "support", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Сегодня отправлено слишком много обращений", "uk": "Сьогодні надіслано забагато звернень", "en": "Too many support messages today" }, "note": { "ru": "Попробуйте завтра или скопируйте текст.", "uk": "Спробуйте завтра або скопіюйте текст.", "en": "Try again tomorrow or copy the text." } },
  SUPPORT_REJECTED: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Сервис поддержки не принял сообщение", "uk": "Сервіс підтримки не прийняв повідомлення", "en": "The support service did not accept the message" }, "note": { "ru": "Проверьте текст и обращение, затем отправьте снова.", "uk": "Перевірте текст і звернення, потім надішліть знову.", "en": "Check the text and the ticket, then send it again." } },
  SUPPORT_RETRY_CHANGED: { "domain": "support", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "Не удалось проверить, дошло ли прошлое сообщение", "uk": "Не вдалося перевірити, чи дійшло попереднє повідомлення", "en": "Could not check whether the previous message arrived" }, "note": { "ru": "Посмотрите переписку с поддержкой, прежде чем писать снова.", "uk": "Перегляньте листування з підтримкою, перш ніж писати знову.", "en": "Look at your conversation with support before you write again." } },
  SUPPORT_UPDATE_REQUIRED: { "domain": "support", "class": "unsupported", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["update_app"], "text": { "ru": "Эта версия Sclyp не может подтвердить отправку", "uk": "Ця версія Sclyp не може підтвердити надсилання", "en": "This version of Sclyp cannot confirm delivery" }, "note": { "ru": "Обновите Sclyp и проверьте переписку с поддержкой.", "uk": "Оновіть Sclyp і перевірте листування з підтримкою.", "en": "Update Sclyp and check your conversation with support." } },
  TICKET_LIMIT: { "domain": "support", "class": "invalid_input", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": [], "text": { "ru": "В это обращение больше нельзя писать", "uk": "У це звернення більше не можна писати", "en": "This ticket takes no more messages" }, "note": { "ru": "Создайте новое обращение.", "uk": "Створіть нове звернення.", "en": "Open a new ticket." } },
  NLE_UPDATE_BACKGROUND_EDITOR_OPEN: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["show_background", "retry_update"], "text": { "ru": "Обновлению мешает проект, открытый в фоне", "uk": "Оновленню заважає проєкт, відкритий у фоні", "en": "A project that is open in the background blocks the update" }, "note": { "ru": "Закройте проект фонового монтажа через «Задачи» или значок Sclyp и повторите установку.", "uk": "Закрийте фоновий проєкт через «Завдання» або значок Sclyp і повторіть установлення.", "en": "Close the background project in Tasks or from the Sclyp icon and retry installation." } },
  UPDATE_AGENT_RUNTIME_IN_USE: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновлению мешает плагин Sclyp в Codex или Claude", "uk": "Оновленню заважає плагін Sclyp у Codex або Claude", "en": "The Sclyp plugin in Codex or Claude blocks the update" }, "note": { "ru": "Отключите плагин Sclyp в Codex или Claude либо закройте подключённое приложение и повторите установку.", "uk": "Від’єднайте плагін Sclyp у Codex чи Claude або закрийте під’єднану програму й повторіть установлення.", "en": "Disconnect the Sclyp plugin in Codex or Claude, or close the connected app, then retry installation." } },
  UPDATE_AWAITING_USER: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Обновление ждёт подтверждения", "uk": "Оновлення чекає на підтвердження", "en": "The update needs your confirmation" }, "note": { "ru": "Решите, когда установить обновление, в настройках Sclyp.", "uk": "Вирішіть, коли встановити оновлення, у налаштуваннях Sclyp.", "en": "Choose when to install the update in Sclyp settings." } },
  UPDATE_CLOSE_PROJECT: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновлению не удалось закрыть открытый проект", "uk": "Оновленню не вдалося закрити відкритий проєкт", "en": "The update could not close the open project" }, "note": { "ru": "Закройте проект и установите обновление ещё раз.", "uk": "Закрийте проєкт і встановіть оновлення ще раз.", "en": "Close the project, then install the update again." } },
  UPDATE_CONNECTION_RESET: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Связь с сервером обновлений прервалась", "uk": "Зв’язок із сервером оновлень перервався", "en": "The connection to the update server was lost" }, "note": { "ru": "Проверьте интернет и повторите попытку.", "uk": "Перевірте інтернет і повторіть спробу.", "en": "Check your connection and try again." } },
  UPDATE_DISK_FULL: { "domain": "update", "class": "disk_full", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk", "retry_update"], "params": { "freeBytes": "count", "needBytes": "count" }, "text": { "ru": "Недостаточно места для обновления", "uk": "Недостатньо місця для оновлення", "en": "There is not enough disk space for the update" }, "note": { "ru": "Освободите место на диске и повторите попытку.", "uk": "Звільніть місце на диску й повторіть спробу.", "en": "Free up disk space and try again." } },
  UPDATE_DISK_WRITE: { "domain": "update", "class": "disk_full", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["free_disk", "retry_update"], "text": { "ru": "Не удалось записать обновление на диск", "uk": "Не вдалося записати оновлення на диск", "en": "Could not write the update to the disk" }, "note": { "ru": "Проверьте, есть ли свободное место, и повторите попытку.", "uk": "Перевірте, чи є вільне місце, і повторіть спробу.", "en": "Check that the disk has free space and try again." } },
  UPDATE_DOWNLOAD_CANCELLED: { "domain": "update", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Загрузка обновления отменена", "uk": "Завантаження оновлення скасовано", "en": "The update download was cancelled" }, "note": { "ru": "Обновление можно загрузить позже.", "uk": "Оновлення можна завантажити пізніше.", "en": "You can download the update later." } },
  UPDATE_DOWNLOAD_CANCEL_FAILED: { "domain": "update", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Загрузку обновления уже нельзя отменить", "uk": "Завантаження оновлення вже не можна скасувати", "en": "The update download can no longer be cancelled" }, "note": { "ru": "Она закончилась или заканчивается. Посмотрите состояние обновления.", "uk": "Воно завершилося або завершується. Перегляньте стан оновлення.", "en": "It has ended or is about to end. See the state of the update." } },
  UPDATE_DOWNLOAD_DEADLINE: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Загрузка приостановлена через шесть часов", "uk": "Завантаження призупинено через шість годин", "en": "The download paused after six hours" }, "note": { "ru": "Проверьте соединение и продолжите загрузку.", "uk": "Перевірте з’єднання й продовжте завантаження.", "en": "Check your connection and resume the download." } },
  UPDATE_DOWNLOAD_NOT_CONFIGURED: { "domain": "update", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Эта сборка Sclyp не обновляется сама", "uk": "Ця збірка Sclyp не оновлюється сама", "en": "This build of Sclyp does not update itself" }, "note": { "ru": "Скачайте новую версию с сайта Sclyp.", "uk": "Завантажте нову версію із сайту Sclyp.", "en": "Download the new version from the Sclyp website." } },
  UPDATE_DOWNLOAD_REFETCH_LIMIT: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Сервер повторно отправляет уже загруженные данные", "uk": "Сервер повторно надсилає вже завантажені дані", "en": "The server keeps sending the same data" }, "note": { "ru": "Проверьте соединение и продолжите загрузку.", "uk": "Перевірте з’єднання й продовжте завантаження.", "en": "Check your connection and resume the download." } },
  UPDATE_DOWNLOAD_STALLED: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Загрузка остановилась после нескольких попыток", "uk": "Завантаження зупинилося після кількох спроб", "en": "The download stalled after several attempts" }, "note": { "ru": "Проверьте соединение и продолжите загрузку.", "uk": "Перевірте з’єднання й продовжте завантаження.", "en": "Check your connection and resume the download." } },
  UPDATE_DOWNLOAD_TOO_SLOW: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Загрузка приостановлена из-за низкой скорости", "uk": "Завантаження призупинено через низьку швидкість", "en": "The connection is too slow to continue the download" }, "note": { "ru": "Проверьте соединение и продолжите загрузку.", "uk": "Перевірте з’єднання й продовжте завантаження.", "en": "Check your connection and resume the download." } },
  UPDATE_EDITOR_ACCESS_REQUIRED: { "domain": "update", "class": "account", "severity": "refused", "scope": "account", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["refresh_access", "retry_update"], "text": { "ru": "Редактор не готов к сохранению перед обновлением", "uk": "Редактор не готовий до збереження перед оновленням", "en": "The editor is not ready to save before the update" }, "note": { "ru": "Проверьте доступ в личном кабинете и повторите установку.", "uk": "Перевірте доступ в особистому кабінеті й повторіть встановлення.", "en": "Check your access on the account page, then install again." } },
  UPDATE_EDITOR_ACCOUNT_PENDING: { "domain": "update", "class": "busy", "severity": "refused", "scope": "account", "evidence": "timing", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": ["retry_update"], "text": { "ru": "Sclyp ещё проверяет доступ", "uk": "Sclyp ще перевіряє доступ", "en": "Sclyp is still checking your access" }, "note": { "ru": "Подождите несколько секунд и повторите установку.", "uk": "Зачекайте кілька секунд і повторіть встановлення.", "en": "Wait a few seconds and install again." } },
  UPDATE_EDITOR_SAVE_UNCONFIRMED: { "domain": "update", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["save_as", "restart_app"], "text": { "ru": "Не удалось подтвердить сохранение в редакторе", "uk": "Не вдалося підтвердити збереження в редакторі", "en": "Could not confirm the save in the editor" }, "note": { "ru": "Не удалось подтвердить сохранение в редакторе. Сохраните проект отдельно и перезапустите Sclyp.", "uk": "Не вдалося підтвердити збереження в редакторі. Збережіть проєкт окремо й перезапустіть Sclyp.", "en": "The editor could not confirm the save. Save a separate copy of your project and restart Sclyp." } },
  UPDATE_ELEVATION_DECLINED: { "domain": "update", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Windows не получил разрешения на установку", "uk": "Windows не отримав дозволу на встановлення", "en": "Windows did not get permission to install" }, "note": { "ru": "Повторите установку и подтвердите запрос Windows.", "uk": "Повторіть встановлення й підтвердьте запит Windows.", "en": "Install again and accept the Windows prompt." } },
  UPDATE_EXIT_STALLED: { "domain": "update", "class": "busy", "severity": "degraded", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Sclyp закрывается дольше обычного", "uk": "Sclyp закривається довше, ніж зазвичай", "en": "Sclyp is taking longer than usual to close" }, "note": { "ru": "Подождите: установка продолжится сама в течение минуты.", "uk": "Зачекайте: встановлення продовжиться саме протягом хвилини.", "en": "Wait: the installation continues by itself within a minute." } },
  UPDATE_FEED_INVALID: { "domain": "update", "class": "invalid_input", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "text": { "ru": "Описание новой версии не прошло проверку", "uk": "Опис нової версії не пройшов перевірку", "en": "The description of the new version did not pass the check" }, "note": { "ru": "Sclyp ничего не изменил. Повторите попытку позже или отправьте отчёт.", "uk": "Sclyp нічого не змінив. Повторіть спробу пізніше або надішліть звіт.", "en": "Sclyp changed nothing. Try again later or send a report." } },
  UPDATE_FILE_CORRUPT: { "domain": "update", "class": "invalid_input", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Файл обновления пришёл повреждённым", "uk": "Файл оновлення надійшов пошкодженим", "en": "The update file arrived damaged" }, "note": { "ru": "Повторная загрузка не помогла. Отправьте отчёт в поддержку.", "uk": "Повторне завантаження не допомогло. Надішліть звіт у підтримку.", "en": "The second download also failed. Send a report to support." } },
  UPDATE_HALTED: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Эту версию отозвали", "uk": "Цю версію відкликали", "en": "This release was withdrawn" }, "note": { "ru": "Проверьте обновления позже. Sclyp дождётся более новой версии.", "uk": "Перевірте оновлення пізніше. Sclyp зачекає на новішу версію.", "en": "Check again later for a newer version." } },
  UPDATE_HANDOFF_COMMITTED: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Установку уже нельзя отменить", "uk": "Встановлення вже неможливо скасувати", "en": "It is too late to cancel this installation" }, "note": { "ru": "Дождитесь запуска Sclyp и проверьте установленную версию.", "uk": "Дочекайтеся запуску Sclyp і перевірте встановлену версію.", "en": "Wait for Sclyp to reopen and check the installed version." } },
  UPDATE_HANDOFF_FAILED: { "domain": "update", "class": "degraded", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "text": { "ru": "Обновление не установилось, Sclyp работает как прежде", "uk": "Оновлення не встановилося, Sclyp працює як раніше", "en": "The update was not installed; Sclyp works as before" }, "note": { "ru": "Сохраните проект и повторите установку.", "uk": "Збережіть проєкт і повторіть встановлення.", "en": "Save your project and try the update again." } },
  UPDATE_HOST_STATUS: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "params": { "http": "count" }, "text": { "ru": "Сервер обновлений ответил ошибкой", "uk": "Сервер оновлень відповів помилкою", "en": "The update server answered with an error" }, "note": { "ru": "Повторите попытку через несколько минут.", "uk": "Повторіть спробу за кілька хвилин.", "en": "Try again in a few minutes." } },
  UPDATE_HOST_TIMEOUT: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Сервер обновлений долго не отвечает", "uk": "Сервер оновлень довго не відповідає", "en": "The update server is not answering" }, "note": { "ru": "Проверьте интернет и повторите попытку через несколько минут.", "uk": "Перевірте інтернет і повторіть спробу за кілька хвилин.", "en": "Check your connection and try again in a few minutes." } },
  UPDATE_INSTALLER_FAILED: { "domain": "update", "class": "degraded", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "params": { "exit": "int" }, "text": { "ru": "Установщик обновления завершился с ошибкой", "uk": "Інсталятор оновлення завершився з помилкою", "en": "The update installer ended with an error" }, "note": { "ru": "Закройте другие программы и повторите установку. Если не поможет, отправьте отчёт.", "uk": "Закрийте інші програми й повторіть встановлення. Якщо не допоможе, надішліть звіт.", "en": "Close other programs and install again. If that does not help, send a report." } },
  UPDATE_INSTALLER_LAUNCH_FAILED: { "domain": "update", "class": "degraded", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "params": { "os": "int" }, "text": { "ru": "Установщик обновления не запустился", "uk": "Інсталятор оновлення не запустився", "en": "The update installer did not start" }, "note": { "ru": "Работает прежняя версия. Повторите установку.", "uk": "Працює попередня версія. Повторіть встановлення.", "en": "The previous version is running. Install the update again." } },
  UPDATE_INSTALLER_RESULT_UNKNOWN: { "domain": "update", "class": "degraded", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Неизвестно, чем закончилась установка обновления", "uk": "Невідомо, чим завершилося встановлення оновлення", "en": "It is not known how the installation of the update ended" }, "note": { "ru": "Не запускайте её второй раз сразу. Перезапустите Sclyp и проверьте версию.", "uk": "Не запускайте його вдруге відразу. Перезапустіть Sclyp і перевірте версію.", "en": "Do not start it again right away. Restart Sclyp and check the version." } },
  UPDATE_INSTALL_CANCELLED: { "domain": "update", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Установка обновления отменена", "uk": "Встановлення оновлення скасовано", "en": "The update was cancelled" }, "note": { "ru": "Сохранённые данные не удалены. Обновиться можно позже из меню Sclyp.", "uk": "Збережені дані не видалено. Оновитися можна пізніше з меню Sclyp.", "en": "Your saved data is still there. You can update later from the Sclyp menu." } },
  UPDATE_INSTALL_TIMEOUT: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Подготовка к обновлению не уложилась в 30 секунд", "uk": "Підготовка до оновлення не вклалася в 30 секунд", "en": "Getting ready for the update took longer than 30 seconds" }, "note": { "ru": "Сохранённые данные не удалены. Посмотрите, какая версия сейчас работает. Если прежняя, дождитесь конца сохранения и экспорта и повторите установку.", "uk": "Збережені дані не видалено. Подивіться, яка версія зараз працює. Якщо попередня, дочекайтеся кінця збереження й експорту та повторіть встановлення.", "en": "Your saved data is still there. See which version is running now. If it is the old one, wait until saving and the export end, then install again." } },
  UPDATE_IN_PROGRESS: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_ms", "retryAfterMs": 3e3, "outcome": "not_done", "actions": [], "text": { "ru": "Sclyp готовится к обновлению", "uk": "Sclyp готується до оновлення", "en": "Sclyp is getting ready for an update" }, "note": { "ru": "Дождитесь конца обновления и повторите.", "uk": "Дочекайтеся кінця оновлення й повторіть.", "en": "Wait until the update has finished, then try again." } },
  UPDATE_MACOS_BUSY: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновление ждёт окончания текущей работы", "uk": "Оновлення чекає на кінець поточної роботи", "en": "The update is waiting for work in progress" }, "note": { "ru": "Завершите текущие операции в Sclyp и закройте другие копии приложения.", "uk": "Завершіть поточні операції в Sclyp і закрийте інші копії застосунку.", "en": "Finish any running tasks in Sclyp and close other copies of the app." } },
  UPDATE_MACOS_CLOSE_EDITOR: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновлению мешает открытый видеоредактор", "uk": "Оновленню заважає відкритий відеоредактор", "en": "The open video editor blocks the update" }, "note": { "ru": "Сохраните проект и закройте видеоредактор перед установкой.", "uk": "Збережіть проєкт і закрийте відеоредактор перед установленням.", "en": "Save your project and close the video editor before installing." } },
  UPDATE_MACOS_SAVED_FILE_CHANGED: { "domain": "update", "class": "conflict", "severity": "refused", "scope": "project", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Файл проекта изменился перед обновлением", "uk": "Файл проєкту змінився перед оновленням", "en": "A project file changed before the update" }, "note": { "ru": "Файл изменился. Сохраните работу ещё раз и повторите установку.", "uk": "Файл змінився. Збережіть роботу ще раз і повторіть установлення.", "en": "A file changed. Save your work again and retry the installation." } },
  UPDATE_MACOS_SAVE_GROUPS: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "В Sclyp остались несохранённые группы текста и снимков", "uk": "У Sclyp залишилися незбережені групи тексту й знімків", "en": "Sclyp still holds unsaved groups of text and screenshots" }, "note": { "ru": "Сохраните всё нужное из групп текста и снимков, затем очистите группы в меню Sclyp.", "uk": "Збережіть потрібні тексти та знімки, а потім очистьте групи в меню Sclyp.", "en": "Save the text and screenshots you need, then clear the groups in the Sclyp menu." } },
  UPDATE_MACOS_STAGE_FAILED: { "domain": "update", "class": "internal", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "text": { "ru": "Не удалось подготовить новую версию к установке", "uk": "Не вдалося підготувати нову версію до встановлення", "en": "Could not prepare the new version for installation" }, "note": { "ru": "Не удалось подготовить приложение к замене. Повторите проверку обновления.", "uk": "Не вдалося підготувати застосунок до заміни. Повторіть перевірку оновлення.", "en": "Could not prepare the app for replacement. Check the update again." } },
  UPDATE_MANUAL_DOWNLOAD_REQUIRED: { "domain": "update", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": [], "text": { "ru": "Это обновление нужно установить вручную", "uk": "Це оновлення потрібно встановити вручну", "en": "This update has to be installed by hand" }, "note": { "ru": "Скачайте новую версию с сайта Sclyp и установите её.", "uk": "Завантажте нову версію із сайту Sclyp і встановіть її.", "en": "Download the new version from the Sclyp website and install it." } },
  UPDATE_NOT_CONFIRMED: { "domain": "update", "class": "degraded", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update", "send_report"], "text": { "ru": "Обновление не установилось", "uk": "Оновлення не встановилося", "en": "The update was not installed" }, "note": { "ru": "Работает прежняя версия. Повторите установку.", "uk": "Працює попередня версія. Повторіть встановлення.", "en": "The previous version is running. Install the update again." } },
  UPDATE_OFFLINE: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Нет связи с сервером обновлений", "uk": "Немає зв’язку із сервером оновлень", "en": "Cannot reach the update server" }, "note": { "ru": "Проверьте интернет и повторите попытку.", "uk": "Перевірте інтернет і повторіть спробу.", "en": "Check your connection and try again." } },
  UPDATE_PREPARATION_MISSING_OWNERS: { "domain": "update", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Sclyp не смог подтвердить, что всё сохранено", "uk": "Sclyp не зміг підтвердити, що все збережено", "en": "Sclyp could not confirm that everything is saved" }, "note": { "ru": "Sclyp не смог подтвердить сохранение всех данных. Сохраните работу, полностью закройте Sclyp и откройте снова.", "uk": "Sclyp не зміг підтвердити збереження всіх даних. Збережіть роботу, повністю закрийте Sclyp і відкрийте знову.", "en": "Sclyp could not confirm that all data was saved. Save your work, quit Sclyp and reopen it." } },
  UPDATE_PREPARATION_RESOURCE_BUSY: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновление ждёт окончания текущей работы", "uk": "Оновлення чекає на кінець поточної роботи", "en": "The update is waiting for work in progress" }, "note": { "ru": "Завершите текущие операции в Sclyp и закройте другие копии приложения.", "uk": "Завершіть поточні операції в Sclyp і закрийте інші копії застосунку.", "en": "Finish any running tasks in Sclyp and close other copies of the app." } },
  UPDATE_RATE_LIMITED: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Лимит установок через агента исчерпан", "uk": "Ліміт встановлень через агента вичерпано", "en": "The agent reached the installation limit" }, "note": { "ru": "Агент может начать установку одной версии до трёх раз за сутки. Вы можете установить обновление сами в настройках Sclyp.", "uk": "Агент може почати встановлення однієї версії до трьох разів за добу. Ви можете встановити оновлення самостійно в налаштуваннях Sclyp.", "en": "An agent can start installing the same version up to three times in 24 hours. You can install it yourself in Sclyp settings." } },
  UPDATE_RECORDING_ACTIVE: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Обновление ждёт окончания записи", "uk": "Оновлення чекає на кінець запису", "en": "The update is waiting for a recording to finish" }, "note": { "ru": "Идёт запись. Остановите её, дождитесь файла и установите обновление ещё раз.", "uk": "Триває запис. Зупиніть його, дочекайтеся файлу і встановіть оновлення ще раз.", "en": "A recording is running. Stop it, wait for its file, then install the update again." } },
  UPDATE_RELEASE_ON_HOLD: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Установка обновления приостановлена", "uk": "Установлення оновлення призупинено", "en": "Installation is on hold" }, "note": { "ru": "Сервер пока не предлагает обновление. Файл сохранён, повторите попытку позже.", "uk": "Сервер поки не пропонує оновлення. Файл збережено, повторіть спробу пізніше.", "en": "The server currently offers no release. Your download is saved. Try again later." } },
  UPDATE_RESTART_FOR_RECORDING: { "domain": "update", "class": "in_use", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Обновлению мешает последняя запись", "uk": "Оновленню заважає останній запис", "en": "The last recording is blocking the update" }, "note": { "ru": "Sclyp не смог завершить последнюю запись, либо её файл изменён, перемещён или открыт в другой программе. Перезапустите Sclyp и установите обновление ещё раз.", "uk": "Sclyp не зміг завершити останній запис, або його файл змінено, переміщено чи відкрито в іншій програмі. Перезапустіть Sclyp і встановіть оновлення ще раз.", "en": "Sclyp could not finish the last recording, or its file was changed, moved or is open in another program. Restart Sclyp, then install the update again." } },
  UPDATE_SETTINGS_CHANGED: { "domain": "update", "class": "conflict", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Настройки изменились во время обновления", "uk": "Налаштування змінилися під час оновлення", "en": "The settings changed during the update" }, "note": { "ru": "Сохраните настройки ещё раз и повторите установку.", "uk": "Збережіть налаштування ще раз і повторіть установлення.", "en": "Save your settings again and retry the installation." } },
  UPDATE_SIGNATURE_INVALID: { "domain": "update", "class": "invalid_input", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "unknown", "actions": ["send_report"], "text": { "ru": "Подпись обновления не прошла проверку", "uk": "Підпис оновлення не пройшов перевірку", "en": "The signature of the update did not pass the check" }, "note": { "ru": "Sclyp не установит этот файл. Отправьте отчёт в поддержку.", "uk": "Sclyp не встановить цей файл. Надішліть звіт у підтримку.", "en": "Sclyp will not install this file. Send a report to support." } },
  UPDATE_STORE_BUSY: { "domain": "update", "class": "in_use", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app"], "text": { "ru": "Прошлая загрузка обновления не закончилась как следует", "uk": "Минуле завантаження оновлення не завершилося як слід", "en": "The last update download did not end properly" }, "note": { "ru": "Сохраните работу и перезапустите Sclyp. Сохранённые данные не удалены.", "uk": "Збережіть роботу й перезапустіть Sclyp. Збережені дані не видалено.", "en": "Save your work and restart Sclyp. Your saved data is still there." } },
  UPDATE_STORE_UNREADABLE: { "domain": "update", "class": "invalid_input", "severity": "failed", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["restart_app", "send_report"], "text": { "ru": "Sclyp не смог прочитать свои данные об обновлениях", "uk": "Sclyp не зміг прочитати свої дані про оновлення", "en": "Sclyp could not read its update data" }, "note": { "ru": "Перезапустите Sclyp. Если не поможет, установите новую версию с сайта.", "uk": "Перезапустіть Sclyp. Якщо не допоможе, встановіть нову версію із сайту.", "en": "Restart Sclyp. If that does not help, install the new version from the website." } },
  UPDATE_SUPERSEDED: { "domain": "update", "class": "busy", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Вышла более новая версия", "uk": "Вийшла новіша версія", "en": "A newer version is available" }, "note": { "ru": "Загрузите новую версию перед установкой.", "uk": "Завантажте нову версію перед установленням.", "en": "Download the new version before installing." } },
  UPDATE_SYSTEM_TOO_OLD: { "domain": "update", "class": "unsupported", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Для новой версии нужна более новая macOS", "uk": "Для нової версії потрібна новіша macOS", "en": "The new version needs a newer macOS" }, "note": { "ru": "Новым версиям Sclyp нужна macOS 15 или новее. Обновите систему, затем проверьте обновление снова. Текущая версия продолжит работать.", "uk": "Новим версіям Sclyp потрібна macOS 15 або новіша. Оновіть систему, потім перевірте оновлення знову. Поточна версія працюватиме далі.", "en": "New versions of Sclyp need macOS 15 or later. Update the system, then check for the update again. The current version keeps working." } },
  UPDATE_TLS: { "domain": "update", "class": "offline", "severity": "failed", "scope": "app", "evidence": "timing", "retry": "after_action", "outcome": "unknown", "actions": ["retry_update"], "text": { "ru": "Не удалось установить защищённое соединение", "uk": "Не вдалося встановити захищене з’єднання", "en": "Could not connect securely to the update server" }, "note": { "ru": "Проверьте интернет и повторите попытку.", "uk": "Перевірте інтернет і повторіть спробу.", "en": "Check your connection and try again." } },
  UPDATE_USER_DECLINED: { "domain": "update", "class": "cancelled", "severity": "refused", "scope": "app", "evidence": "environment", "retry": "no", "outcome": "not_done", "actions": [], "text": { "ru": "Обновление отложено", "uk": "Оновлення відкладено", "en": "Update postponed" }, "note": { "ru": "Обновление можно установить позже в настройках Sclyp.", "uk": "Оновлення можна встановити пізніше в налаштуваннях Sclyp.", "en": "You can install the update later in Sclyp settings." } }
};
var ERROR_ENUMS = { "assetOfflineReason": ["missing", "changed", "denied"], "audioStage": ["filter", "speed", "clip"], "coreStage": ["apply", "validate"], "draftReason": ["draft", "staleFinalRecipe"], "envelopeTable": ["header", "programs", "sources", "targets", "passes", "layers", "issues", "strings", "uniforms"], "exitKind": ["browser_process_exited", "render_process_exited", "page_restarted", "restarts_gave_up"], "exportSetting": ["format", "quality", "frameRate", "audio", "loudness", "pipeline", "videoBitrate", "targetSize"], "listenerChannel": ["change", "commit", "project", "playback"], "openStep": ["webcam-recovery", "recording-sound"], "parkRule": ["media-data", "media-missing", "entity-id", "track-data", "clip-data", "source-range", "timeline-range", "held-frame", "hiding-effect", "effect-data", "transition", "composition", "pronunciation"], "previewCapability": ["webgl2"], "previewPeer": ["engine", "media"], "previewRung": ["safe", "frames-only"], "projectHolder": ["foreground", "background", "other-process"], "projectLevel": ["file", "folder", "volume", "network"], "projectMeasure": ["clips", "bytes"], "repairRule": ["media-offline", "media-data", "entity-id", "sequence-settings", "track-list", "active-sequence", "orphan-track", "source-range", "sequence-length", "project-data"], "revertEntity": ["clip", "effect", "track", "asset", "sequence"], "revertReason": ["changed", "overlap", "locked", "check"], "soundGap": ["source", "mix", "delivery"], "surface": ["main", "editor", "presentation", "montage", "reels", "recording", "overlay", "account", "support", "updates", "preview_worker"] };
var ERROR_COMMANDS = [
  "abort_presentation_export_file",
  "add_recent_image_to_collage",
  "add_screenshot_group_overlay",
  "agent_background_control",
  "agent_background_failed",
  "agent_background_status",
  "agent_bridge_detach",
  "agent_bridge_ready",
  "agent_bridge_reply",
  "agent_bridge_setup",
  "agent_recording_consent",
  "agent_recording_decide",
  "agent_recording_indicator",
  "agent_recording_open_settings",
  "agent_recording_reveal",
  "app_action",
  "auto_layout_screenshot_group",
  "autosave_editor_v2_project",
  "begin_capture",
  "begin_group_capture",
  "begin_presentation_export_file",
  "begin_presentation_recording",
  "begin_quick_recording",
  "begin_screenshot",
  "begin_screenshot_group",
  "bind_editor_v2_project",
  "cancel_capture",
  "cancel_presentation_launcher",
  "choose_custom_arrow",
  "choose_custom_font",
  "choose_presentation_asset",
  "choose_screenshot_directory",
  "choose_video_directory",
  "clear_editor_v2_autosave",
  "clear_group",
  "clear_screenshot_group",
  "commit_presentation_export_file",
  "commit_quick_overlay_position",
  "complete_screenshot",
  "complete_selection",
  "complete_video_selection",
  "copy_editor_v2_png",
  "copy_last_result",
  "copy_recent_image",
  "copy_screenshot_group",
  "create_screenshot_group_folder",
  "create_screenshot_group_from_items",
  "crop_screenshot_group_canvas",
  "crop_screenshot_group_item",
  "delete_teleprompter_voice_model",
  "editor_v2_update_capabilities",
  "editor_v2_update_changed",
  "editor_v2_update_mount",
  "editor_v2_update_prepare",
  "editor_v2_update_retire",
  "editor_v2_update_save",
  "estimate_video_recording_size",
  "finish_presentation_export_file",
  "generate_presentation_captions",
  "get_group_status",
  "get_interface_language",
  "get_interface_theme",
  "get_last_result",
  "get_latest_nle_project_path",
  "get_model_status",
  "get_overlay_frame",
  "get_overlay_payload",
  "get_presentation_project",
  "get_quick_overlay_payload",
  "get_recent_screenshots",
  "get_recent_screenshots_revision",
  "get_screenshot_directory",
  "get_screenshot_group_item_data_url",
  "get_screenshot_group_status",
  "get_settings",
  "get_settings_clipboard",
  "get_teleprompter_voice_models",
  "get_usage_statistics",
  "get_video_directory",
  "get_video_free_space",
  "get_video_runtime",
  "hide_capture_overlays",
  "hide_presentation_launcher_menu_window",
  "hide_presentation_launcher_resize_handoff",
  "hide_quick_overlay_resize_handoff",
  "hide_recording_camera_preview",
  "hide_recording_teleprompter",
  "import_application_font",
  "import_screenshot_group_images",
  "install_teleprompter_voice_model",
  "list_application_fonts",
  "list_presentation_capture_targets",
  "list_recoverable_video_sessions",
  "list_video_audio_devices",
  "load_editor_v2_user_library",
  "macos_main_ready",
  "mark_recording_overlay_ready",
  "merge_screenshot_group_items",
  "move_screenshot_group_item",
  "nle_abort_webcam_attachment",
  "nle_accept_dubbing_licenses",
  "nle_accept_policy_licenses",
  "nle_accept_separation_licenses",
  "nle_adopt_generated_captions",
  "nle_analyze_asset",
  "nle_append_recovery_journal",
  "nle_audio_envelope",
  "nle_begin_webcam_attachment",
  "nle_cancel_job",
  "nle_change_recent",
  "nle_choose_export_path",
  "nle_choose_media_paths",
  "nle_choose_project_path",
  "nle_close_workspace",
  "nle_consolidate_asset",
  "nle_consolidate_project",
  "nle_copy_project",
  "nle_create_project",
  "nle_delete_caption_model",
  "nle_detect_reels_silence",
  "nle_download_caption_model",
  "nle_download_tracking_model",
  "nle_editor_liveness",
  "nle_evaluate_frame",
  "nle_export_plan",
  "nle_file_qa",
  "nle_find_proxies",
  "nle_finish_webcam_attachment",
  "nle_generate_captions",
  "nle_generate_proxy",
  "nle_generate_retime_cache",
  "nle_get_asset_analysis",
  "nle_get_caption_models",
  "nle_get_dubbing_runtime",
  "nle_get_job",
  "nle_get_motion_browser",
  "nle_get_policy_detectors",
  "nle_get_policy_rules",
  "nle_get_separation_runtime",
  "nle_import_captions",
  "nle_install_dubbing_runtime",
  "nle_install_motion_browser",
  "nle_install_policy_detectors",
  "nle_install_separation_runtime",
  "nle_job_session_id",
  "nle_journal_append",
  "nle_layout_evidence",
  "nle_list_private_recovery",
  "nle_motion_choose_image",
  "nle_motion_cleanup_masters",
  "nle_motion_layout",
  "nle_motion_list_templates",
  "nle_motion_recipe_ids",
  "nle_motion_render",
  "nle_motion_render_frame",
  "nle_motion_template_import",
  "nle_open_dubbing_license",
  "nle_open_policy_license",
  "nle_open_project",
  "nle_open_separation_license",
  "nle_open_workspace",
  "nle_page_epoch",
  "nle_picture_adjust_presets_read",
  "nle_picture_adjust_presets_write",
  "nle_policy_scan_file",
  "nle_preview_audio",
  "nle_preview_picture",
  "nle_prioritize_proxy_jobs",
  "nle_probe_asset",
  "nle_project_probe",
  "nle_pronunciation_library_read",
  "nle_pronunciation_library_write",
  "nle_recipe_folders_write",
  "nle_recipe_history_read",
  "nle_recipe_read",
  "nle_recipe_restore",
  "nle_recipe_runs_read",
  "nle_recipe_runs_write",
  "nle_recipe_snapshot_read",
  "nle_recipe_studio_read",
  "nle_recipe_studio_render",
  "nle_recipe_studio_restore",
  "nle_recipe_studio_write",
  "nle_recipe_trash",
  "nle_recipe_voice_refs",
  "nle_recipe_write",
  "nle_recipes_export_save",
  "nle_recipes_import_pick",
  "nle_recipes_read_store",
  "nle_record_voiceover",
  "nle_reels_choose_export_directory",
  "nle_reels_choose_project_directory",
  "nle_reels_create",
  "nle_reels_read",
  "nle_reels_save",
  "nle_reels_store_image",
  "nle_release_project",
  "nle_relink_asset",
  "nle_remove_dubbing_runtime",
  "nle_remove_separation_runtime",
  "nle_renderer_update_ack",
  "nle_reveal_export",
  "nle_save_preview_diagnostics",
  "nle_save_project",
  "nle_set_playback_activity",
  "nle_sound_library_admit",
  "nle_sound_library_choose",
  "nle_sound_library_list",
  "nle_source_analysis_start",
  "nle_source_contact_sheet",
  "nle_source_scene_switches",
  "nle_source_signal_read",
  "nle_start_dubbing",
  "nle_start_export",
  "nle_start_reels_audio_enhancement",
  "nle_start_voice_separation",
  "nle_store_reels_bleep_signal",
  "nle_store_reels_captions",
  "nle_store_reels_image_sound",
  "nle_store_sfx",
  "nle_sync_audio",
  "nle_text_raster_reply",
  "nle_tracking_list",
  "nle_tracking_load",
  "nle_tracking_matte_abort",
  "nle_tracking_matte_begin",
  "nle_tracking_matte_finish",
  "nle_tracking_matte_write",
  "nle_tracking_model_bytes",
  "nle_tracking_models",
  "nle_tracking_store",
  "nle_update_capabilities",
  "nle_update_changed",
  "nle_update_mount",
  "nle_update_prepare",
  "nle_update_retire",
  "nle_update_save",
  "nle_voice_listening_copy",
  "nle_voiceover_control",
  "nle_write_webcam_attachment",
  "nudge_recording_region",
  "official_update_download_cancel",
  "official_update_download_check",
  "official_update_download_status",
  "official_update_install_ready",
  "open_editor_v2_project",
  "open_recent_image_in_workspace",
  "open_recent_media",
  "open_screenshot_directory",
  "open_screenshot_group_item_in_editor",
  "open_video_directory",
  "place_screenshot_group_item_relative",
  "play_screenshot_feedback",
  "poll_print_screen_shortcut",
  "prepare_quick_overlay_expansion",
  "prepare_recording_teleprompter_for_capture",
  "preview_quick_overlay_opacity",
  "publishing_action",
  "publishing_agent",
  "publishing_export",
  "recipe_shop_add_copy",
  "recipe_shop_open_social",
  "recipe_shop_prepare_video",
  "recipe_shop_read_library",
  "recipe_shop_request",
  "recipe_shop_session",
  "recording_webcam_begin",
  "recording_webcam_finalize",
  "recording_webcam_recovery_export",
  "recording_webcam_recovery_list",
  "recording_webcam_update_close_receipt",
  "recording_webcam_update_close_validate",
  "recording_webcam_update_rollback_receipt",
  "recording_webcam_update_rollback_validate",
  "recording_webcam_write",
  "recover_editor_v2_project",
  "recover_latest_editor_v2_project",
  "recover_video_session",
  "redo_screenshot_group",
  "reels_update_capabilities",
  "reels_update_changed",
  "reels_update_mount",
  "reels_update_prepare",
  "reels_update_retire",
  "remove_screenshot_group_item",
  "rename_screenshot_group_folder",
  "reorder_screenshot_group_item",
  "resize_screenshot_group_canvas",
  "resize_screenshot_group_item",
  "resolve_presentation_launcher_menu_direction",
  "reveal_recent_media",
  "rotate_screenshot_group_item",
  "run_quick_overlay_action",
  "save_editor_v2_png",
  "save_editor_v2_project",
  "save_editor_v2_user_library",
  "save_screenshot_group",
  "save_settings",
  "save_teleprompter_settings",
  "sclyp_account_abandon_auth",
  "sclyp_account_billing_checkout",
  "sclyp_account_billing_composite_cabinet",
  "sclyp_account_billing_crypto_checkout",
  "sclyp_account_billing_current_checkout",
  "sclyp_account_billing_history",
  "sclyp_account_billing_now_current",
  "sclyp_account_billing_now_options",
  "sclyp_account_billing_portal",
  "sclyp_account_billing_reconcile",
  "sclyp_account_billing_reopen_checkout",
  "sclyp_account_billing_summary",
  "sclyp_account_logout",
  "sclyp_account_redeem",
  "sclyp_account_refresh",
  "sclyp_account_request_code",
  "sclyp_account_start_trial",
  "sclyp_account_status",
  "sclyp_account_sync",
  "sclyp_account_verify_code",
  "set_default_annotation_color",
  "set_presentation_launcher_menu_open",
  "set_presentation_launcher_resize_surface_hidden",
  "set_quick_overlay_expanded",
  "set_quick_overlay_resize_surface_hidden",
  "set_recording_camera_preview_interactive",
  "set_recording_teleprompter_interactive",
  "set_screenshot_group_canvas_fixed",
  "set_screenshot_group_item_folder",
  "set_screenshot_group_item_index",
  "set_screenshot_group_item_locked",
  "set_settings_clipboard",
  "set_shortcut_recording",
  "set_video_microphone_muted",
  "set_video_recording_paused",
  "show_overlay",
  "show_presentation_launcher_menu_window",
  "show_presentation_launcher_resize_handoff",
  "show_quick_overlay_resize_handoff",
  "show_recording_camera_preview",
  "show_recording_teleprompter",
  "start_presentation_from_launcher",
  "start_quick_overlay_drag",
  "start_recent_media_drag",
  "start_recording_camera_preview_drag",
  "start_recording_overlay_drag",
  "start_recording_region_gesture",
  "start_recording_teleprompter_drag",
  "start_recording_teleprompter_resize",
  "sticker_database_update_ack",
  "stop_video_recording",
  "support_frontend_event",
  "support_prepare_screenshot",
  "support_report_copy",
  "support_report_discard",
  "support_report_preview",
  "support_ticket_create",
  "support_ticket_delete",
  "support_ticket_mark_read",
  "support_ticket_reply",
  "support_ticket_resolve",
  "support_ticket_screenshot",
  "support_ticket_thread",
  "support_tickets_list",
  "toggle_recording_teleprompter",
  "undo_screenshot_group",
  "update_preparation_ack",
  "update_preparation_begin",
  "update_preparation_cancel",
  "update_preparation_status",
  "update_presentation_project",
  "update_screenshot_group_item_geometry",
  "update_screenshot_group_item_image",
  "verify_teleprompter_voice_model",
  "write_presentation_export_file"
];
var ERROR_LEGACY_NAMES = {
  REELS_UPDATE_MissingOwners: "REELS_UPDATE_MISSING_OWNERS",
  UPDATE_PREPARATION_MissingOwners: "UPDATE_PREPARATION_MISSING_OWNERS",
  UPDATE_PREPARATION_ResourceBusy: "UPDATE_PREPARATION_RESOURCE_BUSY"
};
var frozen = {
  ACCESS_DENIED: ["permission", "app"],
  ACCOUNT_REQUEST_REJECTED: ["internal", "account"],
  AGENT_BRIDGE_CLIPBOARD_FAILED: ["internal", "app"],
  AGENT_BRIDGE_CONSENT_FAILED: ["internal", "app"],
  AGENT_BRIDGE_INVALID_ACTION: ["invalid_input", "app"],
  AGENT_BRIDGE_INVALID_INFO: ["internal", "app"],
  AGENT_BRIDGE_INVALID_PATH: ["invalid_input", "app"],
  AGENT_BRIDGE_STATUS_INVALID: ["internal", "app"],
  AGENT_BRIDGE_UNAVAILABLE: ["internal", "app"],
  AGENT_BRIDGE_WINDOW_FORBIDDEN: ["internal", "app"],
  AGENT_CLAUDE_MISSING: ["not_found", "app"],
  AGENT_CODEX_MISSING: ["not_found", "app"],
  AGENT_PLUGIN_BUSY: ["busy", "app"],
  AGENT_PLUGIN_CONFLICT: ["internal", "app"],
  AGENT_PLUGIN_DISABLED: ["internal", "app"],
  AGENT_PLUGIN_FAILED: ["internal", "app"],
  AGENT_PLUGIN_PARTIAL: ["internal", "app"],
  AGENT_PLUGIN_TIMEOUT: ["internal", "app"],
  AGENT_PLUGIN_UNAVAILABLE: ["internal", "app"],
  ALREADY_EXISTS: ["invalid_input", "app"],
  AMBIGUOUS_DIALOGUE_SCOPE: ["invalid_input", "project"],
  ASR_MODEL_MISSING: ["not_found", "job"],
  ASSET_NOT_FOUND: ["not_found", "project"],
  ATTESTATION_EXPIRED: ["internal", "app"],
  ATTESTATION_INVALID: ["internal", "app"],
  AUDIO_ENVELOPE_TOO_LONG: ["invalid_input", "asset"],
  AUDIO_EVENTS_MODEL: ["internal", "asset"],
  AUDIO_EVENTS_MODEL_DOWNLOAD: ["offline", "asset"],
  AUDIO_EVENTS_MODEL_INVALID: ["internal", "asset"],
  AUDIO_EVENTS_MODEL_MISSING: ["not_found", "asset"],
  AUDIO_SYNC_INTERNAL_ERROR: ["internal", "asset"],
  AUDITION_NOT_FINISHED: ["invalid_input", "project"],
  AUTH_EXPIRED: ["internal", "account"],
  AUTH_STATE_CONFLICT: ["internal", "account"],
  BACKGROUND_BUSY: ["in_use", "app"],
  BACKGROUND_OPEN_FAILED: ["internal", "app"],
  BACKGROUND_PAGE_ENDED: ["internal", "app"],
  BEHAVIOR_DEFINITION_MISMATCH: ["invalid_input", "project"],
  BEHAVIOR_GEOMETRY_MISMATCH: ["invalid_input", "project"],
  BLEEP_INTERVAL_OUTSIDE_SOURCE: ["invalid_input", "asset"],
  BLEEP_INTERVAL_OVERLAP: ["invalid_input", "asset"],
  BLEEP_INTERVAL_TOO_LONG: ["invalid_input", "asset"],
  BLEEP_INTERVAL_TRACKS: ["invalid_input", "asset"],
  BLEEP_SOURCE_LIMIT: ["invalid_input", "asset"],
  BLEEP_SOURCE_UNAVAILABLE: ["internal", "asset"],
  BODY_TOO_LARGE: ["invalid_input", "app"],
  BOUNDARY_CONFLICT: ["invalid_input", "project"],
  BUNDLED_FONT_UNAVAILABLE: ["internal", "asset"],
  CANCELLED: ["cancelled", "project"],
  CANVAS_LIMIT: ["invalid_input", "project"],
  CAPTIONS_JOB_NEEDS_PAGE: ["internal", "job"],
  CAPTION_MODEL: ["internal", "job"],
  CAPTION_TRACK_AMBIGUOUS: ["invalid_input", "job"],
  CAPTION_TRACK_NOT_FOUND: ["not_found", "job"],
  CAPTURE_ADMISSION_INVALID: ["internal", "app"],
  CAPTURE_ADMISSION_REQUIRED: ["internal", "app"],
  CAPTURE_CALLER_REJECTED: ["internal", "app"],
  CAPTURE_CLEANUP_UNCONFIRMED: ["internal", "app"],
  CAPTURE_FRAME_UNAVAILABLE: ["internal", "app"],
  CAPTURE_UPDATE_ADMISSION: ["internal", "app"],
  CAPTURE_UPDATE_COMPLETION: ["internal", "app"],
  CAPTURE_UPDATE_START: ["internal", "app"],
  CAPTURE_WINDOW_UNAVAILABLE: ["internal", "app"],
  CAPTURE_WORK_ALREADY_ACTIVE: ["busy", "app"],
  CAPTURE_WORK_REQUIRED: ["internal", "app"],
  CHECKED_CLOSE_ARM_ACK: ["internal", "app"],
  CHECKED_CLOSE_ARM_QUEUE: ["internal", "app"],
  CHECKED_CLOSE_CANCEL_ACK: ["internal", "app"],
  CHECKED_CLOSE_CANCEL_QUEUE: ["internal", "app"],
  CHECKED_CLOSE_CANCEL_STALE: ["internal", "app"],
  CHECKED_CLOSE_ENVIRONMENT_MISSING: ["internal", "app"],
  CHECKED_CLOSE_ENVIRONMENT_REPLACED: ["internal", "app"],
  CHECKED_CLOSE_INVALID_KEY: ["internal", "app"],
  CHECKED_CLOSE_INVALID_SCOPE: ["internal", "app"],
  CHECKED_CLOSE_OUTCOME_MISSING: ["internal", "app"],
  CHECKED_CLOSE_REGISTRY_POISONED: ["internal", "app"],
  CHECKED_CLOSE_ROLLBACK_THREAD_CHANGED: ["internal", "app"],
  CHECKED_CLOSE_SCOPE_CHANGED_DURING_ARM: ["internal", "app"],
  CHECKED_CLOSE_STALE_OR_FAILED_OUTCOME: ["internal", "app"],
  CHECKED_CLOSE_STALE_OUTCOME: ["internal", "app"],
  CHECKED_CLOSE_STALE_WINDOW: ["internal", "app"],
  CHECKED_CLOSE_STRICT_RESERVATION_MISSING: ["internal", "app"],
  CHECKED_CLOSE_TOKEN_INVALID: ["internal", "app"],
  CHECKED_CLOSE_UDF_OWNER_MISSING: ["internal", "app"],
  CHECKED_CLOSE_WINDOW_MISSING: ["internal", "app"],
  CHECKPOINT_INVALID: ["internal", "job"],
  CLIPBOARD_FAILED: ["internal", "app"],
  CLIP_OUTSIDE_SEQUENCE: ["invalid_input", "project"],
  CLIP_OUTSIDE_SOURCE: ["invalid_input", "project"],
  CLOCK_SKEW: ["internal", "app"],
  CLOSE_CANCELLED: ["internal", "project"],
  CLOSE_TIMEOUT: ["internal", "app"],
  COLLAGE_ADMISSION_REQUIRED: ["internal", "app"],
  COLLAGE_GENERATION_CHANGED: ["internal", "app"],
  COLLAGE_GENERATION_EXHAUSTED: ["internal", "app"],
  CONTENT_TYPE: ["internal", "app"],
  CYCLE: ["invalid_input", "project"],
  DECODE_FAILED: ["internal", "asset"],
  DEVICE_PREPARE_CONFLICT: ["internal", "account"],
  DIALOGUE_LOCKED: ["invalid_input", "project"],
  DIALOGUE_SCOPE_UNRESOLVED: ["invalid_input", "project"],
  DIRECTORY_IN_PACKAGE: ["invalid_input", "app"],
  DIRECTORY_MISSING: ["not_found", "app"],
  DIRECTORY_NOT_LOCAL: ["invalid_input", "app"],
  DIRECTORY_PROTECTED: ["invalid_input", "app"],
  DISK_FULL: ["disk_full", "app"],
  DUB_ARCHIVE_UNSAFE: ["internal", "job"],
  DUB_CACHE_ESCAPE: ["internal", "job"],
  DUB_CACHE_UNAVAILABLE: ["internal", "job"],
  DUB_CARRIER_NOT_CUT: ["internal", "job"],
  DUB_CATALOG_INVALID: ["internal", "job"],
  DUB_CATALOG_MISMATCH: ["internal", "job"],
  DUB_CUDA_UNAVAILABLE: ["internal", "job"],
  DUB_DEVICE_UNAVAILABLE: ["internal", "job"],
  DUB_GPU_OUT_OF_MEMORY: ["internal", "job"],
  DUB_HEAD_UNSAFE: ["internal", "job"],
  DUB_INVALID_REQUEST: ["invalid_input", "job"],
  DUB_LICENSE_DECLINED: ["cancelled", "job"],
  DUB_LICENSE_OPEN_FAILED: ["internal", "job"],
  DUB_LICENSE_STALE: ["conflict", "job"],
  DUB_LICENSE_URL_FORBIDDEN: ["internal", "job"],
  DUB_LICENSE_WINDOW_FORBIDDEN: ["internal", "job"],
  DUB_PROJECT_NOT_SAVED: ["invalid_input", "job"],
  DUB_REFERENCE_UNUSABLE: ["internal", "job"],
  DUB_RUNTIME_BUSY: ["internal", "job"],
  DUB_RUNTIME_CHECKSUM: ["internal", "job"],
  DUB_RUNTIME_CONFLICT: ["internal", "job"],
  DUB_RUNTIME_DOWNLOAD: ["offline", "job"],
  DUB_RUNTIME_FREE_SPACE: ["disk_full", "job"],
  DUB_RUNTIME_FREE_SPACE_UNKNOWN: ["internal", "job"],
  DUB_RUNTIME_INSTALL: ["internal", "job"],
  DUB_RUNTIME_INVALID: ["internal", "job"],
  DUB_RUNTIME_MISSING: ["not_found", "job"],
  DUB_RUNTIME_NOT_READY: ["not_found", "job"],
  DUB_RUNTIME_READY: ["invalid_input", "job"],
  DUB_RUNTIME_UNSUPPORTED: ["unsupported", "job"],
  DUB_TAIL_UNSAFE: ["internal", "job"],
  DUB_TAKE_NOT_FOUND: ["not_found", "job"],
  DUB_VOICE_SAMPLE_INVALID: ["invalid_input", "job"],
  DUB_VOICE_SAMPLE_UNUSABLE: ["internal", "job"],
  DUB_WORKER_FAILED: ["internal", "job"],
  DUPLICATE_ROOT: ["invalid_input", "project"],
  DUPLICATE_TRACK: ["invalid_input", "project"],
  EDITOR_ASSET_CAPTURE_OWNER: ["internal", "asset"],
  EDITOR_ASSET_CHANGED: ["conflict", "asset"],
  EDITOR_ASSET_CLEANUP_UNCONFIRMED: ["internal", "asset"],
  EDITOR_ASSET_CLOCK: ["internal", "asset"],
  EDITOR_ASSET_COPY: ["internal", "asset"],
  EDITOR_ASSET_CREATE: ["internal", "asset"],
  EDITOR_ASSET_DIRECTORY: ["internal", "asset"],
  EDITOR_ASSET_DIRECTORY_ESCAPE: ["internal", "asset"],
  EDITOR_ASSET_IDENTITY: ["internal", "asset"],
  EDITOR_ASSET_PLATFORM: ["unsupported", "asset"],
  EDITOR_ASSET_REPLACED: ["internal", "asset"],
  EDITOR_ASSET_RESOURCE_UNAVAILABLE: ["internal", "asset"],
  EDITOR_ASSET_SIZE: ["internal", "asset"],
  EDITOR_ASSET_SOURCE: ["internal", "asset"],
  EDITOR_ASSET_TYPE: ["internal", "asset"],
  EDITOR_ASSET_WRITE: ["internal", "asset"],
  EDITOR_DOCUMENT_CAPABILITY_INVALID: ["internal", "project"],
  EDITOR_DOCUMENT_CLOSE_CHANGED: ["internal", "project"],
  EDITOR_DOCUMENT_CLOSE_WRONG_OPERATION: ["internal", "project"],
  EDITOR_DOCUMENT_DISPOSAL_SNAPSHOT_MISSING: ["internal", "project"],
  EDITOR_DOCUMENT_HELD_FILE_CHANGED: ["internal", "project"],
  EDITOR_DOCUMENT_HELD_FILE_MISSING: ["internal", "project"],
  EDITOR_DOCUMENT_ID_MISMATCH: ["internal", "project"],
  EDITOR_DOCUMENT_INVALID: ["internal", "project"],
  EDITOR_DOCUMENT_NOT_CONFIGURED: ["internal", "project"],
  EDITOR_DOCUMENT_NOT_MOUNTED: ["internal", "project"],
  EDITOR_DOCUMENT_OWNER_INVALID: ["internal", "project"],
  EDITOR_DOCUMENT_POISONED: ["internal", "project"],
  EDITOR_DOCUMENT_PREPARATION_NOT_READY: ["internal", "project"],
  EDITOR_DOCUMENT_REQUIRES_RECOVERY: ["internal", "project"],
  EDITOR_DOCUMENT_REVISION_REUSED: ["internal", "project"],
  EDITOR_DOCUMENT_SNAPSHOT_NOT_ADMITTED: ["internal", "project"],
  EDITOR_DOCUMENT_STALE_OWNER: ["internal", "project"],
  EDITOR_DOCUMENT_STALE_REVISION: ["internal", "project"],
  EDITOR_DOCUMENT_TRANSITION_BUSY: ["internal", "project"],
  EDITOR_DOCUMENT_UNSAVED: ["internal", "project"],
  EDITOR_DOCUMENT_WRONG_OWNER: ["internal", "project"],
  EDITOR_FILENAME_MISSING: ["internal", "project"],
  EDITOR_PARENT_MISSING: ["internal", "project"],
  EDITOR_PREPARATION_STALE: ["internal", "project"],
  EDITOR_PROJECT_INVALID: ["invalid_input", "project"],
  EDITOR_PROJECT_TOO_LARGE: ["invalid_input", "project"],
  EDITOR_UPDATE_CLOSE_CANCELLED: ["cancelled", "project"],
  EDITOR_UPDATE_CLOSE_FROZEN: ["busy", "project"],
  EDITOR_UPDATE_CLOSE_UNAVAILABLE: ["internal", "project"],
  EDITOR_USE_BOUND_DOCUMENT_SAVE: ["internal", "project"],
  EDITOR_WINDOW_PLATFORM_UNSUPPORTED: ["unsupported", "project"],
  EDITOR_WINDOW_POISONED: ["internal", "project"],
  EDITOR_WINDOW_UNAVAILABLE: ["internal", "project"],
  EDITOR_WINDOW_UNTRACKED: ["internal", "project"],
  EDITOR_WINDOW_WRONG_CALLER: ["internal", "project"],
  EMPTY_RANGE: ["invalid_input", "project"],
  ENCODER_TEARDOWN_LOCK: ["internal", "app"],
  ENCODER_TEARDOWN_UNCONFIRMED: ["internal", "app"],
  EVIDENCE_STALE: ["conflict", "project"],
  EXPORT_DESTINATION_EXISTS: ["invalid_input", "app"],
  EXPORT_DESTINATION_IN_PACKAGE: ["invalid_input", "app"],
  EXPORT_DESTINATION_IS_DIRECTORY: ["invalid_input", "app"],
  EXPORT_DESTINATION_NOT_LOCAL: ["invalid_input", "app"],
  EXPORT_DESTINATION_PROTECTED: ["invalid_input", "app"],
  EXPORT_DESTINATION_UNAVAILABLE: ["internal", "app"],
  EXPORT_DISK_SPACE: ["disk_full", "app"],
  EXPORT_FORMAT_MISMATCH: ["invalid_input", "app"],
  EXPORT_PARENT_MISSING: ["not_found", "app"],
  FINANCIAL_PREPARATION_STALE: ["internal", "account"],
  FORBIDDEN_WINDOW: ["internal", "account"],
  FRAGMENT_UNRESOLVED: ["invalid_input", "project"],
  FRAME_INVALID: ["internal", "job"],
  GENERATED_OUTPUT_CHANGED: ["internal", "asset"],
  GENERATED_OUTPUT_EMPTY: ["internal", "asset"],
  GENERATED_OUTPUT_LOCATION: ["internal", "asset"],
  GENERATED_OUTPUT_METADATA: ["internal", "asset"],
  GENERATED_OUTPUT_NAME: ["internal", "asset"],
  GENERATED_OUTPUT_OPEN: ["internal", "asset"],
  GENERATED_OUTPUT_PARENT: ["internal", "asset"],
  GENERATED_OUTPUT_REPARSE: ["internal", "asset"],
  HOLD_OUTSIDE_SOURCE: ["invalid_input", "project"],
  IDEMPOTENCY_CONFLICT: ["invalid_input", "app"],
  INCOMPATIBLE_PRESET: ["invalid_input", "project"],
  INVALID: ["invalid_input", "project"],
  INVALID_ADJUSTMENT_ASSET: ["invalid_input", "project"],
  INVALID_ADJUSTMENT_CLIP: ["invalid_input", "project"],
  INVALID_ARGUMENTS: ["invalid_input", "app"],
  INVALID_ASSET: ["invalid_input", "project"],
  INVALID_BLEEP_INTERVAL: ["invalid_input", "asset"],
  INVALID_BLEND_MODE: ["invalid_input", "project"],
  INVALID_CANVAS: ["invalid_input", "project"],
  INVALID_CAPTURE_WINDOW: ["internal", "app"],
  INVALID_CLIP_RANGE: ["invalid_input", "project"],
  INVALID_COMMAND: ["invalid_input", "project"],
  INVALID_CROP: ["invalid_input", "project"],
  INVALID_DEFINITION: ["invalid_input", "project"],
  INVALID_DIALOGUE_SELECTION: ["invalid_input", "project"],
  INVALID_EFFECT: ["invalid_input", "project"],
  INVALID_HOLD: ["invalid_input", "project"],
  INVALID_ID: ["invalid_input", "project"],
  INVALID_KEYFRAME_INTERPOLATION: ["invalid_input", "project"],
  INVALID_KEYFRAME_TANGENT: ["invalid_input", "project"],
  INVALID_KEYFRAME_TIME: ["invalid_input", "project"],
  INVALID_MOTION_ASSET: ["invalid_input", "project"],
  INVALID_OPACITY: ["invalid_input", "project"],
  INVALID_PARAMS: ["invalid_input", "app"],
  INVALID_PARENT: ["invalid_input", "project"],
  INVALID_PICTURE_ADJUSTMENT: ["invalid_input", "project"],
  INVALID_POINT: ["invalid_input", "project"],
  INVALID_PRESENTATION_COMPOSITION: ["invalid_input", "project"],
  INVALID_PRESET: ["invalid_input", "project"],
  INVALID_PROJECT: ["invalid_input", "project"],
  INVALID_PRONUNCIATION: ["invalid_input", "project"],
  INVALID_PROOF: ["internal", "account"],
  INVALID_PROPERTIES: ["invalid_input", "project"],
  INVALID_RADIUS: ["invalid_input", "project"],
  INVALID_RANGE: ["invalid_input", "project"],
  INVALID_RESOURCE: ["invalid_input", "project"],
  INVALID_REVISION: ["invalid_input", "project"],
  INVALID_SEQUENCE: ["invalid_input", "project"],
  INVALID_SIZE: ["invalid_input", "project"],
  INVALID_TRACK: ["invalid_input", "project"],
  INVALID_TRANSCRIPT_EDITS: ["invalid_input", "project"],
  INVALID_TRANSFORM: ["invalid_input", "project"],
  INVALID_TRANSITION_TIME: ["invalid_input", "project"],
  JSON_INVALID: ["internal", "app"],
  KEYFRAMED_CAMERA: ["invalid_input", "project"],
  KEYFRAMED_SCREEN: ["invalid_input", "project"],
  KNOWN_WORDS_INVALID: ["invalid_input", "project"],
  LAUNCH_FAILED: ["internal", "app"],
  LAUNCH_NOT_ALLOWED: ["permission", "app"],
  LAUNCH_TIMEOUT: ["internal", "app"],
  LAYOUT_EVIDENCE_INCOMPLETE: ["conflict", "project"],
  LAYOUT_PREPARATION_PENDING: ["busy", "job"],
  LICENSE_NOT_INITIALIZED: ["account", "account"],
  LICENSE_STATE_CONFLICT: ["conflict", "account"],
  LISTENING_CACHE_ESCAPE: ["internal", "asset"],
  LISTENING_DISK_FULL: ["disk_full", "asset"],
  LISTENING_NOTHING_AUDIBLE: ["invalid_input", "asset"],
  LISTENING_RANGE_INVALID: ["invalid_input", "asset"],
  LISTENING_SEQUENCE_NOT_FOUND: ["not_found", "asset"],
  LISTENING_TRACK_NOT_AUDIO: ["invalid_input", "asset"],
  LISTENING_TRACK_NOT_FOUND: ["not_found", "asset"],
  LISTENING_UNAVAILABLE: ["internal", "asset"],
  LOW_CONFIDENCE: ["invalid_input", "asset"],
  MEDIA_ANALYSIS_LOCATION: ["internal", "asset"],
  MEDIA_ANALYSIS_OUTPUT_CHANGED: ["internal", "asset"],
  MEDIA_ANALYSIS_PUBLICATION_UNCONFIRMED: ["internal", "asset"],
  MEDIA_CAPTION_ESCAPE: ["internal", "asset"],
  MEDIA_CAPTION_READ: ["internal", "asset"],
  MEDIA_CAPTION_SIZE: ["internal", "asset"],
  MEDIA_CAPTION_SOURCE_CHANGED: ["conflict", "asset"],
  MEDIA_CAPTION_TYPE: ["internal", "asset"],
  MEDIA_CAPTION_UNAVAILABLE: ["internal", "asset"],
  MEDIA_CLOCK_INVALID: ["internal", "asset"],
  MEDIA_COMPILED_SOUND_CHANGED: ["internal", "asset"],
  MEDIA_COMPILED_SOUND_LOCATION: ["internal", "asset"],
  MEDIA_COPY_CHANGED: ["internal", "asset"],
  MEDIA_COPY_CREATE: ["internal", "asset"],
  MEDIA_COPY_FREE_SPACE: ["disk_full", "asset"],
  MEDIA_COPY_NAME: ["internal", "asset"],
  MEDIA_COPY_PARENT: ["internal", "asset"],
  MEDIA_COPY_QUOTA: ["invalid_input", "asset"],
  MEDIA_COPY_READ: ["internal", "asset"],
  MEDIA_COPY_REOPEN: ["internal", "asset"],
  MEDIA_COPY_REPARSE: ["internal", "asset"],
  MEDIA_COPY_SYNC: ["internal", "asset"],
  MEDIA_COPY_UNAVAILABLE: ["internal", "asset"],
  MEDIA_COPY_WRITE: ["internal", "asset"],
  MEDIA_DROP_EVENT_UNAVAILABLE: ["internal", "asset"],
  MEDIA_DROP_LIMIT: ["invalid_input", "asset"],
  MEDIA_EPOCH_EXHAUSTED: ["internal", "asset"],
  MEDIA_EXPORT_NOT_VALIDATED: ["internal", "asset"],
  MEDIA_FILE_DENIED: ["internal", "asset"],
  MEDIA_FILE_REQUIRED: ["invalid_input", "asset"],
  MEDIA_FILE_UNAVAILABLE: ["internal", "asset"],
  MEDIA_GC_ANCESTRY: ["internal", "asset"],
  MEDIA_GC_CAPACITY: ["internal", "asset"],
  MEDIA_GC_CHANGED: ["internal", "asset"],
  MEDIA_GC_CORRUPT: ["internal", "asset"],
  MEDIA_GC_HISTORY: ["internal", "asset"],
  MEDIA_GC_HISTORY_LIMIT: ["internal", "asset"],
  MEDIA_GC_LIVENESS: ["internal", "asset"],
  MEDIA_GC_LIVENESS_BUSY: ["busy", "asset"],
  MEDIA_GC_LIVE_ELSEWHERE: ["internal", "asset"],
  MEDIA_GC_STORAGE: ["internal", "asset"],
  MEDIA_GC_UNAVAILABLE: ["internal", "asset"],
  MEDIA_GC_UNKNOWN_WRITE: ["internal", "asset"],
  MEDIA_GC_VOLUME: ["internal", "asset"],
  MEDIA_GENERATED_ESCAPE: ["internal", "asset"],
  MEDIA_GENERATED_JSON_INVALID: ["internal", "asset"],
  MEDIA_GENERATED_OUTPUT_CHANGED: ["internal", "asset"],
  MEDIA_GENERATED_PARENT: ["internal", "asset"],
  MEDIA_GENERATED_PATH: ["internal", "asset"],
  MEDIA_GENERATED_PUBLICATION_UNCONFIRMED: ["internal", "asset"],
  MEDIA_GENERATED_ROLE: ["internal", "asset"],
  MEDIA_GENERATED_ROOT: ["internal", "asset"],
  MEDIA_GENERATED_UNTRUSTED: ["internal", "asset"],
  MEDIA_GRANT_CONTENT_FREEZE: ["internal", "asset"],
  MEDIA_GRANT_CONTENT_LIMIT: ["internal", "asset"],
  MEDIA_GRANT_CONTENT_READ: ["internal", "asset"],
  MEDIA_GRANT_CORRUPT: ["internal", "asset"],
  MEDIA_GRANT_EXPIRED: ["internal", "asset"],
  MEDIA_GRANT_NAMESPACE: ["internal", "asset"],
  MEDIA_GRANT_NOT_FOUND: ["not_found", "asset"],
  MEDIA_GRANT_PLATFORM: ["unsupported", "asset"],
  MEDIA_GRANT_PRIVATE: ["internal", "asset"],
  MEDIA_GRANT_PROJECT: ["internal", "asset"],
  MEDIA_GRANT_PROJECT_CHANGED: ["internal", "asset"],
  MEDIA_GRANT_PROJECT_REQUIRED: ["internal", "asset"],
  MEDIA_GRANT_RECLAIMED: ["internal", "asset"],
  MEDIA_GRANT_REQUIRED: ["internal", "asset"],
  MEDIA_GRANT_ROLE: ["internal", "asset"],
  MEDIA_GRANT_SAVE_REQUIRED: ["internal", "asset"],
  MEDIA_GRANT_SELECTION_CHANGED: ["internal", "asset"],
  MEDIA_GRANT_SOURCE: ["internal", "asset"],
  MEDIA_GRANT_STORAGE: ["internal", "asset"],
  MEDIA_GRANT_UNKNOWN_WRITE: ["internal", "asset"],
  MEDIA_HARDLINK_DENIED: ["internal", "asset"],
  MEDIA_IDS_EXHAUSTED: ["internal", "asset"],
  MEDIA_INPUT_ADMISSION: ["internal", "asset"],
  MEDIA_INPUT_CHILDREN_UNCONFIRMED: ["internal", "asset"],
  MEDIA_INPUT_COMPLETION: ["internal", "asset"],
  MEDIA_INPUT_NOT_HELD_IN_PLACE: ["internal", "asset"],
  MEDIA_INPUT_READ: ["internal", "asset"],
  MEDIA_INPUT_REOPEN: ["internal", "asset"],
  MEDIA_INPUT_START: ["internal", "asset"],
  MEDIA_LOCK: ["internal", "asset"],
  MEDIA_OFFLINE: ["not_found", "asset"],
  MEDIA_OUTPUT_CHANGED: ["internal", "asset"],
  MEDIA_OUTPUT_ESCAPE: ["internal", "asset"],
  MEDIA_OUTPUT_FREEZE: ["internal", "asset"],
  MEDIA_OUTPUT_HASH_REQUIRED: ["internal", "asset"],
  MEDIA_OUTPUT_HEADER: ["internal", "asset"],
  MEDIA_OUTPUT_PARENT: ["internal", "asset"],
  MEDIA_OUTPUT_PATH: ["internal", "asset"],
  MEDIA_OUTPUT_ROOT: ["internal", "asset"],
  MEDIA_OWNER_CHANGED: ["internal", "asset"],
  MEDIA_OWNER_INVALID: ["internal", "asset"],
  MEDIA_OWNER_PROJECT_MISMATCH: ["internal", "asset"],
  MEDIA_OWNER_REVOKED: ["internal", "asset"],
  MEDIA_OWNER_UNAVAILABLE: ["internal", "asset"],
  MEDIA_PACKAGE_LOCK: ["internal", "asset"],
  MEDIA_PACKAGE_TYPE_DENIED: ["invalid_input", "asset"],
  MEDIA_PACKAGE_UNAVAILABLE: ["internal", "asset"],
  MEDIA_PRODUCED_FILE_CHANGED: ["internal", "asset"],
  MEDIA_PRODUCED_FILE_MISSING: ["not_found", "asset"],
  MEDIA_PRODUCED_MANIFEST_CHANGED: ["internal", "asset"],
  MEDIA_PRODUCED_MANIFEST_MISSING: ["not_found", "asset"],
  MEDIA_PRODUCED_OPERATION: ["internal", "asset"],
  MEDIA_PRODUCED_PATH_CHANGED: ["internal", "asset"],
  MEDIA_PRODUCED_PROJECT: ["internal", "asset"],
  MEDIA_PRODUCED_PROJECT_CHANGED: ["internal", "asset"],
  MEDIA_PRODUCED_ROOT_CHANGED: ["internal", "asset"],
  MEDIA_PROJECT_OUTPUT_CHANGED: ["internal", "asset"],
  MEDIA_PROJECT_RECEIPT_REQUIRED: ["internal", "asset"],
  MEDIA_PROTECTED_ROOT_DENIED: ["internal", "asset"],
  MEDIA_PROXY_OUTPUT_UNAVAILABLE: ["internal", "asset"],
  MEDIA_PROXY_UNTRUSTED: ["internal", "asset"],
  MEDIA_RANGE_INVALID: ["internal", "asset"],
  MEDIA_RANGE_REQUIRED: ["internal", "asset"],
  MEDIA_READ_FAILED: ["internal", "asset"],
  MEDIA_REGISTRY_BUSY: ["busy", "asset"],
  MEDIA_RESOURCE_DTO: ["internal", "asset"],
  MEDIA_RESOURCE_INVALID: ["internal", "asset"],
  MEDIA_RESOURCE_UNAVAILABLE: ["internal", "asset"],
  MEDIA_SAVED_ASSET_DOCUMENT: ["internal", "asset"],
  MEDIA_SAVED_ASSET_DOCUMENT_CHANGED: ["internal", "asset"],
  MEDIA_SAVED_ASSET_EXTERNAL_UNCOVERED: ["internal", "asset"],
  MEDIA_SAVED_ASSET_HOLD_MISSING: ["internal", "asset"],
  MEDIA_SAVED_ASSET_KIND: ["internal", "asset"],
  MEDIA_SAVED_ASSET_MISSING: ["not_found", "asset"],
  MEDIA_SAVED_ASSET_OFFLINE: ["not_found", "asset"],
  MEDIA_SAVED_ASSET_OUTSIDE_OWNED: ["internal", "asset"],
  MEDIA_SAVED_ASSET_OWNERSHIP: ["internal", "asset"],
  MEDIA_SAVED_ASSET_PATH: ["internal", "asset"],
  MEDIA_SAVED_ASSET_ROLE_UNCOVERED: ["internal", "asset"],
  MEDIA_SAVED_ASSET_ROOT: ["internal", "asset"],
  MEDIA_SAVED_ASSET_UNHELD: ["internal", "asset"],
  MEDIA_SAVED_EXTERNAL_CHANGED: ["internal", "asset"],
  MEDIA_SAVED_EXTERNAL_MISSING: ["not_found", "asset"],
  MEDIA_SAVED_REELS_MOMENTS: ["internal", "asset"],
  MEDIA_SAVED_REELS_MOMENT_ASSETS: ["internal", "asset"],
  MEDIA_SAVED_REELS_WORKING: ["internal", "asset"],
  MEDIA_SOURCE_FREEZE: ["internal", "asset"],
  MEDIA_SOURCE_PLATFORM_UNSUPPORTED: ["unsupported", "asset"],
  MEDIA_SOURCE_UNADMITTED: ["internal", "asset"],
  MEDIA_SOURCE_UNAVAILABLE: ["internal", "asset"],
  MEDIA_STAGE_CANCELLED: ["cancelled", "asset"],
  MEDIA_STAGE_CLEANUP: ["internal", "asset"],
  MEDIA_STAGE_CLOCK: ["internal", "asset"],
  MEDIA_STAGE_CREATE: ["internal", "asset"],
  MEDIA_STAGE_DIRECTORY: ["internal", "asset"],
  MEDIA_STAGE_ESCAPE: ["internal", "asset"],
  MEDIA_STAGE_QUOTA: ["invalid_input", "asset"],
  MEDIA_STAGE_READ: ["internal", "asset"],
  MEDIA_STAGE_ROOT: ["internal", "asset"],
  MEDIA_STAGE_SOURCE_CHANGED: ["conflict", "asset"],
  MEDIA_STAGE_SPACE: ["disk_full", "asset"],
  MEDIA_STAGE_WRITE: ["internal", "asset"],
  MEDIA_TARGET_CHANGED: ["internal", "asset"],
  MEDIA_TARGET_UNVERIFIED: ["internal", "asset"],
  MEDIA_THUMBNAIL_DIMENSIONS: ["internal", "asset"],
  MEDIA_THUMBNAIL_INVALID: ["internal", "asset"],
  MEDIA_THUMBNAIL_QUOTA: ["internal", "asset"],
  MEDIA_THUMBNAIL_UNTRUSTED: ["internal", "asset"],
  MEDIA_TYPE_DENIED: ["invalid_input", "asset"],
  MEDIA_WINDOW_DENIED: ["internal", "asset"],
  METHOD_NOT_ALLOWED: ["internal", "app"],
  MISSING_CHILD: ["invalid_input", "project"],
  MISSING_DEFINITION: ["invalid_input", "project"],
  MISSING_ID: ["invalid_input", "project"],
  MISSING_PARENT: ["invalid_input", "project"],
  MISSING_RESOURCE: ["invalid_input", "project"],
  MISSING_ROOT: ["invalid_input", "project"],
  MISSING_SERIES: ["degraded", "job"],
  MOTION_BROWSER_ARCHIVE_UNSAFE: ["internal", "job"],
  MOTION_BROWSER_BUSY: ["busy", "job"],
  MOTION_BROWSER_CATALOG_INVALID: ["internal", "job"],
  MOTION_BROWSER_CHECKSUM: ["internal", "job"],
  MOTION_BROWSER_DOWNLOAD: ["offline", "job"],
  MOTION_BROWSER_IO: ["internal", "job"],
  MOTION_BROWSER_MISSING: ["not_found", "job"],
  MOTION_BROWSER_UNSUPPORTED: ["unsupported", "job"],
  MOTION_CANCELLED: ["cancelled", "job"],
  MOTION_CAPTURE: ["internal", "job"],
  MOTION_CLEANUP_IN_USE: ["in_use", "job"],
  MOTION_CLEANUP_REFUSED: ["internal", "job"],
  MOTION_CLEANUP_UNSAFE: ["internal", "job"],
  MOTION_CLEANUP_WINDOW_DENIED: ["internal", "job"],
  MOTION_CLIP_OUTSIDE_SOURCE: ["invalid_input", "job"],
  MOTION_DURATION_OVERLAP: ["invalid_input", "job"],
  MOTION_ENCODER: ["internal", "job"],
  MOTION_FINALIZE_FAILED: ["internal", "job"],
  MOTION_INVALID_PARAMS: ["invalid_input", "job"],
  MOTION_INVALID_REQUEST: ["invalid_input", "job"],
  MOTION_IO: ["internal", "job"],
  MOTION_NOT_COMMITTED: ["internal", "job"],
  MOTION_PREVIEW_CACHE_MISSING: ["not_found", "job"],
  MOTION_PREVIEW_NOT_A_MASTER: ["internal", "job"],
  MOTION_PROJECT_REQUIRED: ["invalid_input", "job"],
  MOTION_RECIPE_STALE: ["conflict", "job"],
  MOTION_RECIPE_UNKNOWN: ["not_found", "job"],
  MOTION_RENDER: ["internal", "job"],
  MOTION_RENDER_PLATFORM_UNSUPPORTED: ["unsupported", "job"],
  MOTION_RERENDER_FAILED: ["internal", "job"],
  MOTION_STALE: ["conflict", "job"],
  MOTION_TEMPLATE: ["internal", "job"],
  MOTION_TEMPLATE_EXISTS: ["invalid_input", "job"],
  MOTION_TEMPLATE_FOLDER_DENIED: ["internal", "job"],
  MOTION_TEMPLATE_ID_RESERVED: ["internal", "job"],
  MOTION_TEMPLATE_WINDOW_DENIED: ["internal", "job"],
  MOTION_TIMEOUT: ["internal", "job"],
  MOTION_WEBGL: ["internal", "job"],
  MOTION_WEBGL_UNAVAILABLE: ["internal", "job"],
  MOTION_WEBVIEW: ["internal", "job"],
  MOTION_WEBVIEW2_MISSING: ["not_found", "job"],
  MOTION_WEBVIEW_STARTUP: ["internal", "job"],
  MULTIPLE_PARENTS: ["invalid_input", "project"],
  NATIVE_LIMIT: ["invalid_input", "project"],
  NATIVE_REFUSAL: ["internal", "job"],
  NEED_TWO_GROUPS: ["invalid_input", "asset"],
  NLE_DOCUMENT_CLOSE_WRONG_OPERATION: ["internal", "project"],
  NLE_HDR_PROBE_EMPTY: ["internal", "subsystem"],
  NLE_HDR_PROBE_UNDECODABLE: ["internal", "subsystem"],
  NLE_HDR_PROGRAM: ["internal", "subsystem"],
  NLE_HDR_SHADER: ["internal", "subsystem"],
  NLE_HDR_WEBGL2_UNAVAILABLE: ["internal", "subsystem"],
  NLE_RECOVERY_NONCE_UNAVAILABLE: ["internal", "project"],
  NLE_RECOVERY_PLATFORM_UNSUPPORTED: ["unsupported", "project"],
  NLE_RECOVERY_WRONG_CALLER: ["internal", "project"],
  NLE_UPDATE_AUDIO_ACTIVE_TASK_FAILED: ["internal", "project"],
  NLE_UPDATE_AUDIO_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_AUDIO_NOT_AVAILABLE: ["internal", "project"],
  NLE_UPDATE_AUDIO_QUIESCING: ["busy", "project"],
  NLE_UPDATE_BUSY: ["busy", "project"],
  NLE_UPDATE_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_CAPABILITY_INVALID: ["internal", "project"],
  NLE_UPDATE_CLOSE_CHANGED: ["internal", "project"],
  NLE_UPDATE_DOCUMENT_ID: ["internal", "project"],
  NLE_UPDATE_DOCUMENT_REVISION: ["internal", "project"],
  NLE_UPDATE_DOCUMENT_TOO_LARGE: ["internal", "project"],
  NLE_UPDATE_DOM_MEDIA_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_DOM_MEDIA_NOT_AVAILABLE: ["internal", "project"],
  NLE_UPDATE_DOM_MEDIA_QUIESCING: ["busy", "project"],
  NLE_UPDATE_FILE_TOO_LARGE: ["internal", "project"],
  NLE_UPDATE_GENERATION_INVALID: ["internal", "project"],
  NLE_UPDATE_GENERATION_REUSED: ["internal", "project"],
  NLE_UPDATE_GPU_ADMISSION_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_GPU_ADMISSION_FROZEN: ["busy", "project"],
  NLE_UPDATE_GPU_ADMISSION_NOT_AVAILABLE: ["internal", "project"],
  NLE_UPDATE_HELD_FILE_CHANGED: ["internal", "project"],
  NLE_UPDATE_JOBS_ALREADY_FROZEN: ["internal", "project"],
  NLE_UPDATE_JOBS_ALREADY_HELD: ["internal", "project"],
  NLE_UPDATE_JOBS_BUSY: ["busy", "project"],
  NLE_UPDATE_JOBS_CHANGED: ["internal", "project"],
  NLE_UPDATE_JOBS_DOCUMENT_MISSING: ["internal", "project"],
  NLE_UPDATE_JOBS_FROZEN: ["busy", "project"],
  NLE_UPDATE_JOBS_GENERATION_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_JOBS_PREFLIGHT_BUSY: ["busy", "project"],
  NLE_UPDATE_JOBS_PREFLIGHT_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_JOBS_ROOT_MISSING: ["internal", "project"],
  NLE_UPDATE_JOBS_SELECTION_CHANGED: ["internal", "project"],
  NLE_UPDATE_JOBS_SELECTION_MISSING: ["internal", "project"],
  NLE_UPDATE_JOBS_STALE_GENERATION: ["internal", "project"],
  NLE_UPDATE_LOCAL_JOBS_BUSY: ["busy", "project"],
  NLE_UPDATE_LOCAL_JOBS_NOT_AVAILABLE: ["internal", "project"],
  NLE_UPDATE_NATIVE_OWNER_MISSING: ["internal", "project"],
  NLE_UPDATE_NATIVE_SAVE_REQUIRED: ["internal", "project"],
  NLE_UPDATE_NOT_CONFIGURED: ["internal", "project"],
  NLE_UPDATE_NOT_MOUNTED: ["internal", "project"],
  NLE_UPDATE_NO_COMMITTED_SNAPSHOT: ["internal", "project"],
  NLE_UPDATE_OWNER_INVALID: ["internal", "project"],
  NLE_UPDATE_PACKAGE_ADMISSION: ["internal", "project"],
  NLE_UPDATE_PACKAGE_COMPLETION: ["internal", "project"],
  NLE_UPDATE_PACKAGE_START: ["internal", "project"],
  NLE_UPDATE_POISONED: ["internal", "project"],
  NLE_UPDATE_PREPARATION_NOT_READY: ["internal", "project"],
  NLE_UPDATE_RECOVERY_REQUIRED: ["internal", "project"],
  NLE_UPDATE_REELS_OWNER_REQUIRED: ["internal", "project"],
  NLE_UPDATE_RENDERER_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_RENDERER_REQUEST_INVALID: ["internal", "project"],
  NLE_UPDATE_RENDERER_ROLLBACK_FAILED: ["internal", "project"],
  NLE_UPDATE_REVISION_CHANGED: ["internal", "project"],
  NLE_UPDATE_SAVE_REVISION_CHANGED: ["internal", "project"],
  NLE_UPDATE_SESSION_CLOSED: ["internal", "project"],
  NLE_UPDATE_SNAPSHOT_NOT_ADMITTED: ["internal", "project"],
  NLE_UPDATE_STALE_DOCUMENT: ["internal", "project"],
  NLE_UPDATE_STALE_OWNER: ["internal", "project"],
  NLE_UPDATE_STALE_PREPARATION: ["internal", "project"],
  NLE_UPDATE_STANDALONE_ALREADY_FROZEN: ["internal", "project"],
  NLE_UPDATE_STANDALONE_BUSY: ["busy", "project"],
  NLE_UPDATE_STANDALONE_FROZEN: ["busy", "project"],
  NLE_UPDATE_STANDALONE_GENERATION_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_STANDALONE_OPERATIONS_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_STANDALONE_STALE_GENERATION: ["internal", "project"],
  NLE_UPDATE_UNCOMMITTED_OR_STALE: ["internal", "project"],
  NLE_UPDATE_UNCOMMITTED_TRANSACTION: ["internal", "project"],
  NLE_UPDATE_UNSAVED: ["internal", "project"],
  NLE_UPDATE_WEBCAM_ALREADY_FROZEN: ["internal", "project"],
  NLE_UPDATE_WEBCAM_ALREADY_HELD: ["internal", "project"],
  NLE_UPDATE_WEBCAM_BUSY: ["busy", "project"],
  NLE_UPDATE_WEBCAM_CHANGED: ["internal", "project"],
  NLE_UPDATE_WEBCAM_FROZEN: ["busy", "project"],
  NLE_UPDATE_WEBCAM_GENERATION_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_WEBCAM_OPERATION: ["internal", "project"],
  NLE_UPDATE_WEBCAM_OPERATIONS_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_WEBCAM_STALE_GENERATION: ["internal", "project"],
  NLE_UPDATE_WINDOW_ALREADY_FROZEN: ["internal", "project"],
  NLE_UPDATE_WINDOW_CHANGED: ["internal", "project"],
  NLE_UPDATE_WINDOW_FROZEN: ["busy", "project"],
  NLE_UPDATE_WINDOW_GENERATION_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_WINDOW_OPENS_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_WINDOW_OPEN_BUSY: ["busy", "project"],
  NLE_UPDATE_WINDOW_OWNER_BUSY: ["busy", "project"],
  NLE_UPDATE_WINDOW_OWNER_FROZEN: ["busy", "project"],
  NLE_UPDATE_WINDOW_OWNER_MISMATCH: ["internal", "project"],
  NLE_UPDATE_WINDOW_OWNER_MUTATIONS_EXHAUSTED: ["internal", "project"],
  NLE_UPDATE_WINDOW_REQUIRED: ["internal", "project"],
  NLE_UPDATE_WINDOW_STALE_GENERATION: ["internal", "project"],
  NLE_UPDATE_WINDOW_TOKEN_UNAVAILABLE: ["internal", "project"],
  NLE_UPDATE_WORKER_CANCELLED: ["cancelled", "project"],
  NLE_UPDATE_WORKER_NOT_AVAILABLE: ["internal", "project"],
  NLE_UPDATE_WORKER_NOT_DRAINED: ["internal", "project"],
  NLE_UPDATE_WORKER_QUIESCING: ["busy", "project"],
  NLE_UPDATE_WRONG_WINDOW: ["internal", "project"],
  NLE_WINDOW_PLATFORM_UNSUPPORTED: ["unsupported", "project"],
  NLE_WINDOW_UNAVAILABLE: ["internal", "project"],
  NLE_WORKER: ["internal", "project"],
  NODE_KEY_MISMATCH: ["invalid_input", "project"],
  NODE_NOT_FOUND: ["not_found", "project"],
  NONCE_EXPIRED_OR_USED: ["conflict", "account"],
  NONCE_REUSED: ["conflict", "app"],
  NOT_CAMERA: ["invalid_input", "project"],
  NO_AUDIO: ["unsupported", "asset"],
  NO_CAPTURE_START: ["internal", "app"],
  NO_DIALOGUE: ["invalid_input", "project"],
  NO_ENVELOPE: ["degraded", "project"],
  NO_MUSIC: ["degraded", "asset"],
  NO_OVERLAP: ["invalid_input", "asset"],
  NO_PROJECT: ["invalid_input", "project"],
  NO_REFERENCE: ["invalid_input", "asset"],
  NO_RESULT: ["invalid_input", "asset"],
  NO_SPEECH: ["invalid_input", "project"],
  NUDITY_MODEL_OUTPUT: ["internal", "job"],
  OCR_ADMISSION_INVALID: ["internal", "app"],
  OCR_ADMISSION_REQUIRED: ["internal", "app"],
  OCR_CALLER_REJECTED: ["internal", "app"],
  OCR_NONCE_PLATFORM_UNSUPPORTED: ["unsupported", "app"],
  OCR_NONCE_UNAVAILABLE: ["internal", "app"],
  OPEN_FAILED: ["internal", "project"],
  ORPHAN_ROOT: ["invalid_input", "project"],
  ORPHAN_TRACK: ["invalid_input", "project"],
  OUTPUT_VALIDATION_TIMEOUT: ["internal", "job"],
  OUT_OF_RANGE: ["invalid_input", "project"],
  OVERLAY_ADMISSION_OVERFLOW: ["internal", "app"],
  OVERLAY_ADMISSION_POISONED: ["internal", "app"],
  OVERLAY_STREAM_INCOMPLETE: ["internal", "app"],
  OVERLAY_UPDATE_BUSY: ["busy", "app"],
  OVERLAY_UPDATE_FROZEN: ["busy", "app"],
  OVERLAY_UPDATE_NOT_CONFIGURED: ["internal", "app"],
  OVERLAY_UPDATE_PINNED: ["internal", "app"],
  OVERLAY_UPDATE_STALE_GENERATION: ["internal", "app"],
  OVERLAY_UPDATE_STALE_OPERATION: ["internal", "app"],
  OVERLAY_UPDATE_STALE_PIN: ["internal", "app"],
  OVER_LIMIT: ["degraded", "project"],
  OWNER_KEY_INVALID: ["internal", "app"],
  OWNER_REQUEST_INVALID: ["internal", "account"],
  OWNER_UNAVAILABLE: ["internal", "project"],
  PACKAGE_PATH_NOT_BOUND: ["internal", "project"],
  PARENT_MISMATCH: ["invalid_input", "project"],
  PARENT_NOT_FOUND: ["not_found", "project"],
  PAY_AMOUNT_BELOW_MINIMUM: ["invalid_input", "account"],
  PAY_CURRENCY_UNAVAILABLE: ["unsupported", "account"],
  PERSON_MATTE_OUTDATED: ["internal", "job"],
  PERSON_MATTE_QA: ["internal", "job"],
  PERSON_MODEL_INVALID: ["internal", "job"],
  POLICY_DETECTORS_CHECKSUM: ["internal", "job"],
  POLICY_DETECTORS_DOWNLOAD: ["offline", "job"],
  POLICY_DETECTORS_INVALID: ["internal", "job"],
  POLICY_DETECTORS_MISSING: ["not_found", "job"],
  POLICY_LICENSE_DECLINED: ["cancelled", "job"],
  POLICY_LICENSE_OPEN_FAILED: ["internal", "job"],
  POLICY_LICENSE_STALE: ["conflict", "job"],
  POLICY_LICENSE_URL_FORBIDDEN: ["internal", "job"],
  POLICY_LICENSE_WINDOW_FORBIDDEN: ["internal", "job"],
  POLICY_RULES_INVALID: ["internal", "job"],
  POLICY_SCAN_NO_FRAMES: ["invalid_input", "job"],
  POLICY_SCAN_NO_VIDEO: ["unsupported", "job"],
  PRESENTATION_ASSET_KIND_UNSUPPORTED: ["unsupported", "app"],
  PRESENTATION_EXPORT_SETUP_UNCONFIRMED: ["internal", "app"],
  PRESENTATION_LEGACY_ALREADY_HELD: ["internal", "app"],
  PRESENTATION_LEGACY_HOLD: ["internal", "app"],
  PRESENTATION_LEGACY_OPERATION: ["internal", "app"],
  PRESENTATION_LEGACY_OUTPUT_CHANGED: ["internal", "app"],
  PRESENTATION_LEGACY_PARENT: ["internal", "app"],
  PRESENTATION_LEGACY_PATH: ["internal", "app"],
  PRESENTATION_LEGACY_SELECTION_CHANGED: ["internal", "app"],
  PRESENTATION_OWNED_MEDIA_ALREADY_HELD: ["internal", "app"],
  PRESENTATION_OWNED_MEDIA_NLE_OWNER_MISSING: ["internal", "app"],
  PRESENTATION_OWNED_MEDIA_ROOT_MISSING: ["internal", "app"],
  PRESENTATION_OWNED_MEDIA_SELECTION_CHANGED: ["internal", "app"],
  PRESENTATION_OWNED_MEDIA_SELECTION_MISSING: ["internal", "app"],
  PRESENTATION_PACKAGE_PATH_MISSING: ["internal", "app"],
  PRESENTATION_PACKAGE_PRODUCER_MISMATCH: ["internal", "app"],
  PRESENTATION_PACKAGE_RECEIPT_MISSING: ["internal", "app"],
  PRESENTATION_PACKAGE_REOPEN_PATH_CHANGED: ["internal", "app"],
  PRESENTATION_PACKAGE_REOPEN_STALE: ["internal", "app"],
  PRESENTATION_PACKAGE_WINDOW_CHANGED: ["internal", "app"],
  PRESENTATION_PACKAGE_WINDOW_MISSING: ["internal", "app"],
  PRESENTATION_PACKAGE_WRONG_MODE: ["internal", "app"],
  PRESENTATION_PRODUCER_ALREADY_HELD: ["internal", "app"],
  PRESENTATION_PRODUCER_HOLD_SUPERSEDED: ["internal", "app"],
  PRESENTATION_PROJECT_UNAVAILABLE: ["internal", "app"],
  PRESENTATION_RELINK_REQUIRED: ["not_found", "app"],
  PRESENTATION_SERIALIZE: ["internal", "app"],
  PRESETS_CONFLICT: ["conflict", "project"],
  PRESETS_INVALID: ["invalid_input", "project"],
  PREVIEW_AUDIO_BUSY: ["busy", "subsystem"],
  PREVIEW_AUDIO_CANCELLED: ["cancelled", "subsystem"],
  PREVIEW_AUDIO_DECODE: ["internal", "subsystem"],
  PREVIEW_AUDIO_FAILED: ["internal", "subsystem"],
  PREVIEW_AUDIO_INVALID: ["internal", "subsystem"],
  PREVIEW_AUDIO_MEMORY: ["internal", "subsystem"],
  PREVIEW_AUDIO_TIMEOUT: ["internal", "subsystem"],
  PREVIEW_AUDIO_UNCONFIRMED: ["internal", "subsystem"],
  PREVIEW_AUDIO_UNSUPPORTED: ["unsupported", "subsystem"],
  PRODUCTION_BILLING_OWNER_ONLY: ["internal", "account"],
  PRODUCTION_NOW_OWNER_ONLY: ["internal", "account"],
  PROJECT_PAGE_ENDED: ["internal", "project"],
  PRONUNCIATION_CONFLICT: ["conflict", "project"],
  PRONUNCIATION_INVALID: ["invalid_input", "project"],
  PROXY_OUTPUT_CHANGED: ["internal", "asset"],
  PROXY_OUTPUT_FREEZE: ["internal", "asset"],
  PROXY_OUTPUT_LOCATION: ["internal", "asset"],
  PROXY_OUTPUT_METADATA: ["internal", "asset"],
  PROXY_OUTPUT_PARENT: ["internal", "asset"],
  PROXY_OUTPUT_PUBLICATION_UNCONFIRMED: ["internal", "asset"],
  PROXY_OUTPUT_READ: ["internal", "asset"],
  PROXY_OUTPUT_READONLY: ["internal", "asset"],
  PUBLICATION_CLEANUP_UNCONFIRMED: ["internal", "app"],
  PUBLICATION_CLOCK_UNAVAILABLE: ["internal", "app"],
  PUBLICATION_CREATE: ["internal", "app"],
  PUBLICATION_EXISTING_ASSET_MISMATCH: ["internal", "app"],
  PUBLICATION_ID_EXHAUSTED: ["internal", "app"],
  PUBLICATION_NO_PARENT: ["internal", "app"],
  PUBLICATION_STAGE: ["internal", "app"],
  PUBLICATION_TEMP_COLLISION: ["internal", "app"],
  QUICK_AUDIO_CLOSE_ALREADY_HELD: ["internal", "app"],
  QUICK_AUDIO_CLOSE_POISONED: ["internal", "app"],
  QUICK_AUDIO_NOT_READY: ["internal", "app"],
  QUICK_AUDIO_PRODUCER_MISMATCH: ["internal", "app"],
  QUICK_AUDIO_RECEIPT_MISSING: ["internal", "app"],
  QUICK_AUDIO_WRONG_MODE: ["internal", "app"],
  QUICK_MEDIA_ALREADY_HELD: ["internal", "app"],
  QUICK_OUTPUT_CHANGED: ["internal", "app"],
  QUICK_OUTPUT_CLOSE_ALREADY_HELD: ["internal", "app"],
  QUICK_OUTPUT_CLOSE_POISONED: ["internal", "app"],
  QUICK_OUTPUT_HOLD: ["internal", "app"],
  QUICK_OUTPUT_METADATA: ["internal", "app"],
  QUICK_OUTPUT_NOT_READY: ["internal", "app"],
  QUICK_OUTPUT_OPERATION_CHANGED: ["internal", "app"],
  QUICK_OUTPUT_OWNER_CHANGED: ["internal", "app"],
  QUICK_OUTPUT_PRODUCER_MISMATCH: ["internal", "app"],
  QUICK_OUTPUT_READ: ["internal", "app"],
  QUICK_OUTPUT_RECEIPT_MISSING: ["internal", "app"],
  QUICK_OUTPUT_WRONG_MODE: ["internal", "app"],
  RECENT_MEDIA_CHANGED: ["conflict", "asset"],
  RECENT_MEDIA_KIND: ["unsupported", "asset"],
  RECENT_MEDIA_ROOT: ["internal", "asset"],
  RECENT_MEDIA_UNAVAILABLE: ["internal", "asset"],
  RECIPE_BUNDLE_INVALID: ["invalid_input", "app"],
  RECIPE_CHECKLIST_OPEN: ["degraded", "app"],
  RECIPE_CHECKLIST_UNREADABLE: ["degraded", "app"],
  RECIPE_CHECK_NEEDS_EVIDENCE: ["invalid_input", "app"],
  RECIPE_CONFIRM_UI_ONLY: ["permission", "app"],
  RECIPE_EXISTS: ["invalid_input", "app"],
  RECIPE_EXPORT_EXTENSION: ["invalid_input", "app"],
  RECIPE_EXTENDS_CYCLE: ["invalid_input", "app"],
  RECIPE_EXTENDS_DEPTH: ["invalid_input", "app"],
  RECIPE_FOLDER_CYCLE: ["invalid_input", "app"],
  RECIPE_FOLDER_NOT_EMPTY: ["invalid_input", "app"],
  RECIPE_GATE_NEEDS_APPROVAL: ["invalid_input", "app"],
  RECIPE_GATE_NEEDS_QUOTE: ["invalid_input", "app"],
  RECIPE_HISTORY_COMPACTED: ["invalid_input", "app"],
  RECIPE_HISTORY_GAP: ["invalid_input", "app"],
  RECIPE_IMPORT_PARTIAL: ["degraded", "app"],
  RECIPE_INVALID: ["invalid_input", "app"],
  RECIPE_ITEM_EXISTS: ["invalid_input", "app"],
  RECIPE_ITEM_INACTIVE: ["invalid_input", "app"],
  RECIPE_LEGACY_UNREADABLE: ["internal", "app"],
  RECIPE_LIMIT: ["invalid_input", "app"],
  RECIPE_NOT_FOUND: ["not_found", "app"],
  RECIPE_OVERRIDE_UNKNOWN: ["not_found", "app"],
  RECIPE_PARENT_MISSING: ["not_found", "app"],
  RECIPE_PROJECT_UNSAVED: ["invalid_input", "app"],
  RECIPE_RUN_EXISTS: ["invalid_input", "app"],
  RECIPE_RUN_INVALID: ["invalid_input", "app"],
  RECIPE_SLUG_TAKEN: ["invalid_input", "app"],
  RECIPE_SOURCE_NEEDS_QUOTE: ["invalid_input", "app"],
  RECIPE_STAGE_IN_USE: ["invalid_input", "app"],
  RECIPE_STORE_CONFLICT: ["conflict", "app"],
  RECIPE_STUDIO_ASSEMBLED: ["invalid_input", "app"],
  RECIPE_STUDIO_CONFLICT: ["conflict", "app"],
  RECIPE_STUDIO_DUPLICATE: ["invalid_input", "app"],
  RECIPE_STUDIO_EVIDENCE: ["invalid_input", "app"],
  RECIPE_STUDIO_INCOMPLETE: ["invalid_input", "app"],
  RECIPE_STUDIO_INVALID: ["invalid_input", "app"],
  RECIPE_STUDIO_LIMIT: ["invalid_input", "app"],
  RECIPE_STUDIO_MEDIA: ["invalid_input", "app"],
  RECIPE_STUDIO_OFFLINE: ["not_found", "app"],
  RECIPE_STUDIO_ORDER: ["invalid_input", "app"],
  RECIPE_STUDIO_REVIEW: ["invalid_input", "app"],
  RECIPE_STUDIO_SOURCE: ["invalid_input", "app"],
  RECIPE_TARGET_IMPLICIT: ["degraded", "app"],
  RECIPE_TARGET_UNKNOWN: ["not_found", "app"],
  RECIPE_UNKNOWN_STAGE: ["invalid_input", "app"],
  RECIPE_UNKNOWN_TOOL: ["invalid_input", "app"],
  RECIPE_USER_ONLY: ["permission", "app"],
  RECIPE_WRITE_INVALID: ["invalid_input", "app"],
  RECORDING_ASSETS_OPERATION: ["internal", "app"],
  RECORDING_BUSY: ["busy", "app"],
  RECORDING_CAPTURE_CLEANUP_UNCONFIRMED: ["internal", "app"],
  RECORDING_INVALID_STATE: ["invalid_input", "app"],
  RECORDING_LIMIT: ["invalid_input", "app"],
  RECORDING_NOT_FOUND: ["not_found", "app"],
  RECORDING_OPERATION_CONFLICT: ["invalid_input", "app"],
  RECORDING_OUTPUT_CHANGED: ["internal", "app"],
  RECORDING_OUTPUT_CLEANUP_UNCONFIRMED: ["internal", "app"],
  RECORDING_OUTPUT_CREATE: ["internal", "app"],
  RECORDING_OUTPUT_EMPTY: ["internal", "app"],
  RECORDING_OUTPUT_METADATA: ["internal", "app"],
  RECORDING_OUTPUT_NAME: ["internal", "app"],
  RECORDING_OUTPUT_PARENT: ["internal", "app"],
  RECORDING_OUTPUT_PATH: ["internal", "app"],
  RECORDING_OUTPUT_REOPEN: ["internal", "app"],
  RECORDING_OUTPUT_REPARSE: ["internal", "app"],
  RECORDING_OUTPUT_ROLE: ["internal", "app"],
  RECORDING_OUTPUT_UNTRACKED: ["internal", "app"],
  RECORDING_PACKAGE_ASSET: ["internal", "app"],
  RECORDING_PACKAGE_ASSET_CHANGED: ["internal", "app"],
  RECORDING_PACKAGE_ASSET_HASH: ["internal", "app"],
  RECORDING_PACKAGE_CONTAINER: ["internal", "app"],
  RECORDING_PACKAGE_CONTAINER_CHANGED: ["internal", "app"],
  RECORDING_PACKAGE_COPY: ["internal", "app"],
  RECORDING_PACKAGE_CREATE: ["internal", "app"],
  RECORDING_PACKAGE_FLUSH: ["internal", "app"],
  RECORDING_PACKAGE_HOLD: ["internal", "app"],
  RECORDING_PACKAGE_IDENTITY: ["internal", "app"],
  RECORDING_PACKAGE_METADATA: ["internal", "app"],
  RECORDING_PACKAGE_OPERATION: ["internal", "app"],
  RECORDING_PACKAGE_PARENT: ["internal", "app"],
  RECORDING_PACKAGE_PARENT_CHANGED: ["internal", "app"],
  RECORDING_PACKAGE_PUBLICATION_UNCONFIRMED: ["internal", "app"],
  RECORDING_PACKAGE_READ: ["internal", "app"],
  RECORDING_PACKAGE_RECEIPT_REQUIRED: ["internal", "app"],
  RECORDING_PACKAGE_REPARSE: ["internal", "app"],
  RECORDING_PACKAGE_REPLACED: ["internal", "app"],
  RECORDING_PACKAGE_ROOT: ["internal", "app"],
  RECORDING_PACKAGE_TELEMETRY: ["internal", "app"],
  RECORDING_PACKAGE_TELEMETRY_UNCONFIRMED: ["internal", "app"],
  RECORDING_PACKAGE_WRITE_UNCONFIRMED: ["internal", "app"],
  RECORDING_PUBLICATION_UNCONFIRMED: ["internal", "app"],
  RECORDING_SOURCE_METADATA: ["internal", "app"],
  RECORDING_SOURCE_READ: ["internal", "app"],
  RECORDING_SOURCE_RECEIPT_REQUIRED: ["internal", "app"],
  RECORDING_SOURCE_TYPE: ["internal", "app"],
  RECORDING_SOURCE_UNAVAILABLE: ["internal", "app"],
  RECORDING_UNAVAILABLE: ["internal", "app"],
  RECORDING_WEBCAM_ALREADY_HELD: ["internal", "app"],
  RECORDING_WORKER_CLOSE_ALREADY_HELD: ["internal", "app"],
  REELS_CLIPBOARD_LANE_UNAVAILABLE: ["internal", "project"],
  REELS_CLIPBOARD_TIME_OVERFLOW: ["internal", "project"],
  REELS_CLIPBOARD_UNAVAILABLE: ["internal", "project"],
  REELS_DOCUMENT_BUSY: ["busy", "project"],
  REELS_DOCUMENT_CLOSE_WRONG_OPERATION: ["internal", "project"],
  REELS_DOCUMENT_CONFLICT: ["in_use", "project"],
  REELS_DOCUMENT_PATH_MISMATCH: ["internal", "project"],
  REELS_OWNED_MEDIA_ALREADY_HELD: ["internal", "project"],
  REELS_OWNED_MEDIA_OWNER_MISSING: ["internal", "project"],
  REELS_PROJECT_BUSY: ["busy", "project"],
  REELS_PROJECT_REQUIRED: ["invalid_input", "project"],
  REELS_SESSION_CLOSED: ["internal", "project"],
  REELS_SESSION_CLOSED_AFTER_SAVE: ["internal", "project"],
  REELS_SESSION_EXHAUSTED: ["internal", "project"],
  REELS_SESSION_UNKNOWN: ["internal", "project"],
  REELS_UPDATE_CAPABILITY_INVALID: ["internal", "project"],
  REELS_UPDATE_CLOSE_CHANGED: ["internal", "project"],
  REELS_UPDATE_CLOSE_RESOURCE_MISSING: ["internal", "project"],
  REELS_UPDATE_DOCUMENT_ID: ["internal", "project"],
  REELS_UPDATE_DOCUMENT_REVISION: ["internal", "project"],
  REELS_UPDATE_DOCUMENT_TOO_LARGE: ["internal", "project"],
  REELS_UPDATE_FILE_TOO_LARGE: ["internal", "project"],
  REELS_UPDATE_GENERATION_INVALID: ["internal", "project"],
  REELS_UPDATE_GENERATION_REUSED: ["internal", "project"],
  REELS_UPDATE_HELD_FILE_CHANGED: ["internal", "project"],
  REELS_UPDATE_IDENTITY_MISMATCH: ["internal", "project"],
  REELS_UPDATE_NOT_CONFIGURED: ["internal", "project"],
  REELS_UPDATE_NOT_MOUNTED: ["internal", "project"],
  REELS_UPDATE_OWNER_INVALID: ["internal", "project"],
  REELS_UPDATE_PACKAGE_REQUIRED: ["internal", "project"],
  REELS_UPDATE_POISONED: ["internal", "project"],
  REELS_UPDATE_PREPARATION_NOT_READY: ["internal", "project"],
  REELS_UPDATE_RECOVERY_REQUIRED: ["internal", "project"],
  REELS_UPDATE_SAVE_AS_REQUIRES_OWNER: ["internal", "project"],
  REELS_UPDATE_SNAPSHOT_NOT_ADMITTED: ["internal", "project"],
  REELS_UPDATE_STALE_DOCUMENT: ["internal", "project"],
  REELS_UPDATE_STALE_OWNER: ["internal", "project"],
  REELS_UPDATE_STALE_PREPARATION: ["internal", "project"],
  REELS_UPDATE_UNCOMMITTED_OR_STALE: ["internal", "project"],
  REELS_UPDATE_UNEXPECTED_PREPARATION_RESOURCE: ["internal", "project"],
  REELS_UPDATE_UNSAVED: ["internal", "project"],
  REELS_UPDATE_WORKING_ID: ["internal", "project"],
  REELS_UPDATE_WRONG_WINDOW: ["internal", "project"],
  REELS_WINDOW_PLATFORM_UNSUPPORTED: ["unsupported", "project"],
  REELS_WINDOW_UNAVAILABLE: ["internal", "project"],
  REFERENCE_BOUNDARY_UNSAFE: ["invalid_input", "project"],
  REFERENCE_NO_AUDIO: ["unsupported", "asset"],
  REFERENCE_OFFLINE: ["not_found", "asset"],
  REFERENCE_SHORT: ["degraded", "project"],
  REFERENCE_SPEED: ["invalid_input", "asset"],
  REFERENCE_TOO_LONG: ["invalid_input", "project"],
  REFERENCE_TOO_SHORT: ["invalid_input", "project"],
  RELEASE_URL_INVALID: ["internal", "app"],
  RELINK_MOMENTS_FAILED: ["internal", "asset"],
  REPORT_MISMATCH: ["internal", "app"],
  REPORT_TOO_LARGE: ["invalid_input", "app"],
  REQUEST_LIMIT: ["invalid_input", "job"],
  REQUEST_REJECTED: ["internal", "account"],
  RESULT_TOO_LARGE: ["invalid_input", "app"],
  ROOT_HAS_PARENT: ["invalid_input", "project"],
  SAME_LANGUAGE: ["invalid_input", "project"],
  SCAN_INCOMPLETE: ["degraded", "project"],
  SCAN_MISMATCH: ["invalid_input", "project"],
  SCAN_UNBOUND: ["degraded", "project"],
  SCHEMA_INVALID: ["invalid_input", "project"],
  SCLYP_CONFLICTING_LICENSE_PROFILES: ["internal", "app"],
  SCLYP_ENFORCEMENT_REQUIRES_PRESERVATION: ["internal", "app"],
  SCLYP_TEST_FEATURE_IN_RELEASE: ["internal", "app"],
  SCOPE_DENIED: ["internal", "app"],
  SEGMENT_TIMING: ["degraded", "project"],
  SEPARATION_CACHE_ESCAPE: ["internal", "job"],
  SEPARATION_CACHE_UNAVAILABLE: ["internal", "job"],
  SEPARATION_INVALID_REQUEST: ["invalid_input", "job"],
  SEPARATION_NO_AUDIO: ["unsupported", "job"],
  SEPARATION_OUT_OF_MEMORY: ["internal", "job"],
  SEPARATION_PROJECT_NOT_SAVED: ["invalid_input", "job"],
  SEPARATION_RUNTIME_INVALID: ["internal", "job"],
  SEPARATION_RUNTIME_NOT_READY: ["not_found", "job"],
  SEPARATION_WORKER_FAILED: ["internal", "job"],
  SEQUENCE_NOT_FOUND: ["invalid_input", "project"],
  SERVICE_BUSY: ["busy", "app"],
  SESSION_LIMIT: ["unsupported", "project"],
  SHARED_RETIREMENT_PROCESS_MISMATCH: ["internal", "app"],
  SHARED_RETIREMENT_WINDOWS_INCOMPLETE: ["internal", "app"],
  SHARED_UDF_COHORT_CHANGED: ["internal", "app"],
  SHARED_UDF_COHORT_STALE: ["internal", "app"],
  SHARED_UDF_REGISTRY_NOT_EMPTY: ["internal", "app"],
  SHARED_UDF_RETIREMENT_SCOPE_CHANGED: ["internal", "app"],
  SHARED_UDF_RETIREMENT_STALE: ["internal", "app"],
  SHARED_WINDOW_JOIN_INCOMPLETE: ["internal", "app"],
  SHARED_WINDOW_JOIN_INVALID_SCOPE: ["internal", "app"],
  SHARED_WINDOW_JOIN_REGISTRY_CHANGED: ["internal", "app"],
  SHARED_WINDOW_JOIN_STALE_CLOSE: ["internal", "app"],
  SHARED_WINDOW_JOIN_STALE_DESTROYED: ["internal", "app"],
  SHARED_WINDOW_JOIN_UNKNOWN_WINDOW: ["internal", "app"],
  SHEET_TOO_LARGE: ["invalid_input", "job"],
  SIGNATURE_INVALID: ["internal", "app"],
  SLOT_TOO_SHORT: ["invalid_input", "project"],
  SOUND_LIBRARY_FILE_UNAVAILABLE: ["internal", "asset"],
  SOUND_LIBRARY_FOLDER_DENIED: ["internal", "asset"],
  SOUND_LIBRARY_LOCK: ["internal", "asset"],
  SOUND_LIBRARY_NETWORK_DENIED: ["unsupported", "asset"],
  SOUND_LIBRARY_NOT_LISTED: ["not_found", "asset"],
  SOUND_LIBRARY_PATH_INVALID: ["invalid_input", "asset"],
  SOUND_LIBRARY_UNAVAILABLE: ["internal", "asset"],
  SOUND_LIBRARY_WINDOW_DENIED: ["internal", "asset"],
  SOURCE_ANALYSIS_ABORTED: ["internal", "job"],
  SOURCE_ANALYSIS_CACHE_ESCAPE: ["internal", "job"],
  SOURCE_ANALYSIS_CALIBRATION_CHANGED: ["conflict", "job"],
  SOURCE_ANALYSIS_CALIBRATION_FAILED: ["internal", "job"],
  SOURCE_ANALYSIS_LAYOUT_REQUIRED: ["invalid_input", "job"],
  SOURCE_ANALYSIS_NO_WEBCAM: ["invalid_input", "job"],
  SOURCE_ANALYSIS_PROBE_FAILED: ["internal", "job"],
  SOURCE_ANALYSIS_STALLED: ["internal", "job"],
  SOURCE_HAS_NO_AUDIO: ["unsupported", "asset"],
  SOURCE_HAS_NO_VIDEO: ["unsupported", "job"],
  SOURCE_NOTICE_OPEN_FAILED: ["internal", "app"],
  SOURCE_TIME_MISMATCH: ["invalid_input", "project"],
  SPEECH_ACTIVITY_MODEL_INVALID: ["internal", "job"],
  SPEECH_ACTIVITY_MODEL_MISSING: ["not_found", "job"],
  SPEECH_SECTIONS_FAILED: ["internal", "job"],
  STALE_AUDIO_EVIDENCE: ["conflict", "asset"],
  STALE_CAPTURE_START: ["conflict", "app"],
  STREAM_CHANGED: ["degraded", "project"],
  SUPPORT_DISABLED: ["unsupported", "app"],
  SUPPORT_NOT_CONFIGURED: ["unsupported", "app"],
  SUPPORT_UNAVAILABLE: ["internal", "app"],
  SYNC_REPLY_SUPERSEDED: ["conflict", "account"],
  TAKE_RENDER_UNAVAILABLE: ["degraded", "project"],
  TEMPLATE_VERSION_CHANGED: ["invalid_input", "job"],
  TEXT_INVALID: ["invalid_input", "app"],
  TICKET_INVALID: ["invalid_input", "app"],
  TICKET_NOT_FOUND: ["not_found", "app"],
  TIMELINE_MISMATCH: ["degraded", "project"],
  TOO_MANY_GROUPS: ["invalid_input", "asset"],
  TOO_MANY_SEGMENTS: ["invalid_input", "project"],
  TOO_SHORT: ["invalid_input", "asset"],
  TRACKING_MODEL_MISSING: ["not_found", "job"],
  TRACKING_PROJECT_UNSAVED: ["invalid_input", "job"],
  TRACK_NOT_FOUND: ["invalid_input", "project"],
  TRANSACTION_MISMATCH: ["internal", "project"],
  TRANSCRIPT_MISSING: ["not_found", "project"],
  TRUSTED_SOURCE_REQUIRED: ["internal", "account"],
  UNAUTHORIZED: ["permission", "app"],
  UNKNOWN: ["internal", "app"],
  UNMAPPED: ["degraded", "project"],
  UNSUPPORTED: ["unsupported", "asset"],
  UNSUPPORTED_EDIT: ["unsupported", "project"],
  UNSUPPORTED_RENDERER: ["unsupported", "project"],
  UNSUPPORTED_SPEED: ["unsupported", "asset"],
  UNSUPPORTED_VERSION: ["unsupported", "project"],
  UPDATE_CLOSE_FROZEN: ["busy", "app"],
  UPDATE_DOWNLOAD_FORBIDDEN: ["internal", "app"],
  UPDATE_DOWNLOAD_WORKER_FAILED: ["internal", "app"],
  UPDATE_EXIT_CANCELLED: ["cancelled", "app"],
  UPDATE_EXIT_CODE_UNCONFIRMED: ["internal", "app"],
  UPDATE_EXIT_CREATION_UNAVAILABLE: ["internal", "app"],
  UPDATE_EXIT_INVALID_SCOPE: ["internal", "app"],
  UPDATE_EXIT_INVALID_SELF: ["internal", "app"],
  UPDATE_EXIT_OPEN_FAILED: ["internal", "app"],
  UPDATE_EXIT_OWNER_SCOPE_INCOMPLETE: ["internal", "app"],
  UPDATE_EXIT_PROCESS_STILL_LIVE: ["internal", "app"],
  UPDATE_EXIT_STALE_OPERATION: ["internal", "app"],
  UPDATE_EXIT_STALE_PROCESS: ["internal", "app"],
  UPDATE_EXIT_WAIT_FAILED: ["internal", "app"],
  UPDATE_GENERATION_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_ACK_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_ACK_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_ACK_TIMEOUT: ["internal", "app"],
  UPDATE_GUARDIAN_ALREADY_COMMITTED: ["internal", "app"],
  UPDATE_GUARDIAN_BASELINE_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_CLEANUP_RUNNING: ["internal", "app"],
  UPDATE_GUARDIAN_CLEANUP_UNCERTAIN: ["internal", "app"],
  UPDATE_GUARDIAN_COMMIT_TIMEOUT: ["internal", "app"],
  UPDATE_GUARDIAN_COPY_CHANGED: ["internal", "app"],
  UPDATE_GUARDIAN_COPY_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_DEPENDENCY_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_DEPENDENCY_MISSING: ["internal", "app"],
  UPDATE_GUARDIAN_HWND_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_IMAGE_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_IMAGE_MISSING: ["internal", "app"],
  UPDATE_GUARDIAN_INSTALL_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_INSTALL_UNKNOWN: ["internal", "app"],
  UPDATE_GUARDIAN_LAUNCH_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_NONCE_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_NOT_COMMITTED: ["internal", "app"],
  UPDATE_GUARDIAN_NOT_CONFIGURED: ["internal", "app"],
  UPDATE_GUARDIAN_PARENT_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_PIPE_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_PIPE_LIMIT: ["internal", "app"],
  UPDATE_GUARDIAN_PIPE_MISSING: ["internal", "app"],
  UPDATE_GUARDIAN_PIPE_READ: ["internal", "app"],
  UPDATE_GUARDIAN_PIPE_UTF8: ["internal", "app"],
  UPDATE_GUARDIAN_PROCESS_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_GUARDIAN_PROCESS_SCOPE_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_PROTOCOL_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_REQUEST_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_REQUEST_TIMEOUT: ["internal", "app"],
  UPDATE_GUARDIAN_RETAINED_OR_EXIT_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_ROOT_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_SPAWN_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_SUPERVISOR_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_TEMP_FAILED: ["internal", "app"],
  UPDATE_GUARDIAN_TEMP_INVALID: ["internal", "app"],
  UPDATE_GUARDIAN_WAIT_UNCERTAIN: ["internal", "app"],
  UPDATE_GUARDIAN_WORKER_FAILED: ["internal", "app"],
  UPDATE_HOOK_ACCOUNT_MISSING: ["internal", "app"],
  UPDATE_HOOK_DOWNLOAD_MISSING: ["internal", "app"],
  UPDATE_HOOK_EDITOR_MISSING: ["internal", "app"],
  UPDATE_HOOK_EVIDENCE_FAILED: ["internal", "app"],
  UPDATE_HOOK_EVIDENCE_INVALID: ["internal", "app"],
  UPDATE_HOOK_LIBRARY_MISSING: ["internal", "app"],
  UPDATE_HOOK_MAIN_UNOBSERVED: ["internal", "app"],
  UPDATE_HOOK_NLE_MISSING: ["internal", "app"],
  UPDATE_HOOK_PHASE_INVALID: ["internal", "app"],
  UPDATE_HOOK_PRODUCERS_MISSING: ["internal", "app"],
  UPDATE_HOOK_REGISTRATION_NOT_IDLE: ["internal", "app"],
  UPDATE_HOOK_SAFETY_MISSING: ["internal", "app"],
  UPDATE_HOOK_SETTINGS_MISSING: ["internal", "app"],
  UPDATE_HOOK_WINDOWS_MISSING: ["internal", "app"],
  UPDATE_HOOK_WINDOWS_POISONED: ["internal", "app"],
  UPDATE_INSTALL_NOT_READY: ["internal", "app"],
  UPDATE_INSTALL_STATUS_INVALID: ["internal", "app"],
  UPDATE_PREFLIGHT_APP_STATE_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_DOCUMENT_REQUEST_AMBIGUOUS: ["internal", "app"],
  UPDATE_PREFLIGHT_DOCUMENT_REQUEST_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_EDITOR_HOST_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_LIBRARY_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_LIVE_WINDOW_REPLACED: ["internal", "app"],
  UPDATE_PREFLIGHT_LIVE_WINDOW_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_PREFLIGHT_NATIVE_OWNER_DUPLICATE: ["internal", "app"],
  UPDATE_PREFLIGHT_NATIVE_OWNER_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_NLE_HOST_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_NLE_STATE_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_OVERLAY_WINDOW_REPLACED: ["internal", "app"],
  UPDATE_PREFLIGHT_OVERLAY_WINDOW_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_PREFLIGHT_REELS_HOST_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_RUNTIME_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_RUNTIME_POISONED: ["internal", "app"],
  UPDATE_PREFLIGHT_SAFETY_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_SETTINGS_MISSING: ["internal", "app"],
  UPDATE_PREFLIGHT_UNEXPECTED_COMPLETE: ["internal", "app"],
  UPDATE_PREFLIGHT_WINDOW_NATIVE_HANDLE_UNAVAILABLE: ["internal", "app"],
  UPDATE_PREFLIGHT_WINDOW_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_PREPARATION_EXPIRED_BEFORE_NOTIFY: ["internal", "app"],
  UPDATE_PREPARATION_LIBRARY_OWNER_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_NATIVE_OWNER_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_NLE_CHALLENGE_UNAVAILABLE: ["internal", "app"],
  UPDATE_PREPARATION_NLE_OWNER_COUNT: ["internal", "app"],
  UPDATE_PREPARATION_NOTIFY_FAILED: ["internal", "app"],
  UPDATE_PREPARATION_NOT_CONFIGURED: ["internal", "app"],
  UPDATE_PREPARATION_NOT_READY: ["internal", "app"],
  UPDATE_PREPARATION_OWNER_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_POISONED: ["internal", "app"],
  UPDATE_PREPARATION_SETTINGS_OWNER_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_CHALLENGE_UNAVAILABLE: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_HWND_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_MAIN_MISSING: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_NOTIFY_FAILED: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_STALE_GENERATION: ["internal", "app"],
  UPDATE_PREPARATION_STICKER_WRONG_CALLER: ["internal", "app"],
  UPDATE_PREPARATION_TIMER_UNAVAILABLE: ["internal", "app"],
  UPDATE_PREPARATION_UNTRACKED_WINDOW: ["internal", "app"],
  UPDATE_PREPARATION_WRONG_CALLER: ["internal", "app"],
  UPDATE_PREPARATION_WRONG_CAMERA_WINDOW: ["internal", "app"],
  UPDATE_STATUS_INVALID: ["internal", "app"],
  UPDATE_UDF_CANCEL_STALE: ["internal", "app"],
  UPDATE_UDF_ENVIRONMENT_MISMATCH: ["internal", "app"],
  UPDATE_UDF_ENVIRONMENT_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_ARGUMENTS_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_ARM_CALLBACK_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_ARM_THREAD_CHANGED: ["internal", "app"],
  UPDATE_UDF_EXIT_ENVIRONMENT_REPLACED: ["internal", "app"],
  UPDATE_UDF_EXIT_EVENT_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_MAIN_IDENTITY_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_MAIN_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_SCOPE_NOT_RETIRED: ["internal", "app"],
  UPDATE_UDF_EXIT_STALE_OR_PROCESS_LIVE: ["internal", "app"],
  UPDATE_UDF_EXIT_WATCH_DUPLICATE: ["internal", "app"],
  UPDATE_UDF_EXIT_WATCH_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_WATCH_RELEASE_MISSING: ["internal", "app"],
  UPDATE_UDF_EXIT_WATCH_REMOVE_FAILED: ["internal", "app"],
  UPDATE_UDF_EXIT_WATCH_THREAD_CHANGED: ["internal", "app"],
  UPDATE_UDF_EXPECTED_PATH_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_BROWSER_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_CALLBACK_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_CHECK_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_ENVIRONMENT_REPLACED: ["internal", "app"],
  UPDATE_UDF_HOLD_INVALID_PROCESS: ["internal", "app"],
  UPDATE_UDF_HOLD_LOST: ["internal", "app"],
  UPDATE_UDF_HOLD_MAIN_IDENTITY_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_MAIN_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_NONCE_EXHAUSTED: ["internal", "app"],
  UPDATE_UDF_HOLD_PROCESS_STILL_LIVE: ["internal", "app"],
  UPDATE_UDF_HOLD_RELEASE_FAILED: ["internal", "app"],
  UPDATE_UDF_HOLD_RELEASE_MISSING: ["internal", "app"],
  UPDATE_UDF_HOLD_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_UDF_HOLD_STALE: ["internal", "app"],
  UPDATE_UDF_HOLD_STALE_OBSERVATION: ["internal", "app"],
  UPDATE_UDF_HWND_MISSING: ["internal", "app"],
  UPDATE_UDF_PATH_MISSING: ["internal", "app"],
  UPDATE_UDF_PROCESS_ALREADY_EXITED: ["internal", "app"],
  UPDATE_UDF_PROCESS_IDENTITY_UNAVAILABLE: ["internal", "app"],
  UPDATE_UDF_PROCESS_INVENTORY_INVALID: ["internal", "app"],
  UPDATE_UDF_PROCESS_INVENTORY_TIMEOUT: ["internal", "app"],
  UPDATE_UDF_PROCESS_INVENTORY_UNAVAILABLE: ["internal", "app"],
  UPDATE_UDF_PROCESS_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_UDF_PROCESS_SCOPE_MISSING: ["internal", "app"],
  UPDATE_UDF_PRODUCT_ID_CHANGED: ["internal", "app"],
  UPDATE_UDF_PRODUCT_PATH_MISSING: ["internal", "app"],
  UPDATE_UDF_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_UDF_STALE_OPERATION: ["internal", "app"],
  UPDATE_UDF_UI_CALLBACK_MISSING: ["internal", "app"],
  UPDATE_UDF_WINDOW_MISSING: ["internal", "app"],
  UPDATE_UDF_WINDOW_REPLACED: ["internal", "app"],
  UPDATE_UDF_WINDOW_SCOPE_CHANGED: ["internal", "app"],
  UPDATE_UDF_ZERO_BROWSER_PID: ["internal", "app"],
  UPDATE_UDF_ZERO_COM_IDENTITY: ["internal", "app"],
  UPDATE_UDF_ZERO_HWND: ["internal", "app"],
  USAGE_PERSISTENCE_PENDING: ["internal", "app"],
  VALIDATION_FAILED: ["internal", "project"],
  VOICE_FILE_CONFLICT: ["conflict", "app"],
  VOICE_FILE_INVALID: ["invalid_input", "app"],
  VOICE_LINT_RULES_SKIPPED: ["internal", "project"],
  VOICE_LINT_RULES_UNAVAILABLE: ["internal", "project"],
  VOICE_LINT_RULE_TIMEOUT: ["internal", "project"],
  VOICE_LINT_WORKER_UNAVAILABLE: ["internal", "project"],
  VOICE_SAMPLE_INVALID: ["invalid_input", "project"],
  WINDOW_DENIED: ["internal", "app"],
  WORD_BOUNDARIES_REQUIRED: ["invalid_input", "asset"],
  WORD_SOURCE_STALE: ["conflict", "project"],
  YAMNET_WEIGHTS_INVALID: ["internal", "job"]
};
var LEGACY_ERRORS = frozen;

var alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
var reference = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => alphabet[byte % 32]).join("");
var validRef = (value) => typeof value === "string" && /^[0-9A-HJKMNP-TV-Z]{6}$/.test(value);
var object = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var pages =  new WeakMap();
var domCodes = {
  AbortError: "CANCELLED",
  NotAllowedError: "ACCESS_DENIED",
  SecurityError: "ACCESS_DENIED",
  QuotaExceededError: "FS_DISK_FULL",
  NotFoundError: "NOT_FOUND",
  NotSupportedError: "UNSUPPORTED_MODE",
  TimeoutError: "TIMEOUT",
  InvalidStateError: "BUSY"
};
var details =  new WeakMap();
var commands = new Set(ERROR_COMMANDS);
function registered(name) {
  if (typeof name !== "string") return;
  if (Object.hasOwn(ERROR_LEGACY_NAMES, name)) return ERROR_LEGACY_NAMES[name];
  if (Object.hasOwn(ERRORS, name) || Object.hasOwn(LEGACY_ERRORS, name)) return name;
}
var AppError = class _AppError extends Error {
  constructor(code, params, ref, cause) {
    super(code);
    this.code = code;
    this.params = params;
    this.ref = ref;
    this.cause = cause;
  }
  v = 1;
  static fromPage(surface, value, report) {
    if (value instanceof _AppError) return asAppError(value);
    const saved = object(value) && pages.get(value);
    if (saved) return saved;
    const dom = typeof DOMException !== "undefined" && value instanceof DOMException;
    let error = asAppError(dom ? { code: Object.hasOwn(domCodes, value.name) ? domCodes[value.name] : "INTERNAL" } : value);
    const detail = dom ? value.message : details.get(error);
    if (error.code === "INTERNAL") error = new _AppError("INTERNAL", { surface }, error.ref);
    if (detail) details.set(error, detail);
    if (object(value)) pages.set(value, error);
    if (report && !(typeof value === "string" && registered(value)) && !(object(value) && (validRef(value.ref) || !(value instanceof Error) && registered(value.code)))) {
      try {
        report(error, detail);
      } catch {
      }
    }
    return error;
  }
  toString() {
    return this.code;
  }
  paramsFor(code) {
    return this.code === code ? this.params : void 0;
  }
};
var safe = (v) => typeof v === "string" && !!v && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v);
var id = (v) => typeof v === "string" && /^[a-zA-Z0-9_.:-]{1,128}$/.test(v);
var place = /^[A-Za-z]{1,40}(?:\[(?:\*|\d{1,6})\])*(?:\.[A-Za-z]{1,40}(?:\[(?:\*|\d{1,6})\])*)*$/;
function offenders(value) {
  if (!Array.isArray(value)) return;
  const result = [];
  for (const item of value) {
    if (!object(item) || !id(item.assetId) || !Array.isArray(item.clipIds) || !item.clipIds.every(id) || item.reason !== "draft" && item.reason !== "staleFinalRecipe") return;
    result.push({ assetId: item.assetId, clipIds: item.clipIds, reason: item.reason });
  }
  return result;
}
function field(type, value) {
  if (type === "count" || type === "int") return typeof value === "number" && Number.isSafeInteger(value) && (type === "int" || value >= 0) ? value : void 0;
  if (type === "list:id") return Array.isArray(value) ? value.filter(id).slice(0, 64) : void 0;
  if (type === "list:struct:draftOffender") return offenders(value);
  if (type === "list:hash") return Array.isArray(value) && value.length && value.every((v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v)) ? value : void 0;
  if (!safe(value)) return;
  if (type.startsWith("enum:")) return ERROR_ENUMS[type.slice(5)]?.includes(value) ? value : void 0;
  if (type === "code") return registered(value);
  if (type === "command") return commands.has(value) ? value : void 0;
  if (type === "hash") return /^[0-9a-f]{64}$/.test(value) ? value : void 0;
  if (type === "place") return value.length <= 400 && place.test(value) ? value : void 0;
  if (type === "name") return value.length <= 255 && !/[\\/<>]/.test(value) ? value : void 0;
  if (type === "path" || type.startsWith("id:") && id(value)) return value;
}
var shortcut = /^(?:(?:Command|Cmd|Control|Ctrl|Option|Alt|Shift|Meta|Super)\+){1,4}(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Space|Enter|Tab|Backspace|Delete|Home|End|PageUp|PageDown|Up|Down|Left|Right|PrintScreen|[\x60=\[\]\\;',.\/-])$/i;
function paramsFor(code, input) {
  const spec = ERRORS[code]?.params;
  if (!spec || !object(input)) return;
  const result = {};
  for (const [name, type] of Object.entries(spec)) {
    const raw = input[name];
    const value = code === "SHORTCUT_TAKEN" && name === "shortcut" ? safe(raw) && shortcut.test(raw) ? raw : void 0 : field(type, raw);
    if (value !== void 0) result[name] = value;
  }
  return Object.keys(result).length ? result : void 0;
}
var literals =  new Map([
  ["NLE project already exists", "PROJECT_ALREADY_EXISTS"],
  ["Unsupported Sclyp NLE project", "UNSUPPORTED_VERSION"],
  ["Replacement asset fingerprint does not match the offline media", "MEDIA_RELINK_FINGERPRINT_MISMATCH"],
  ["Replacement asset is offline", "MEDIA_RELINK_OFFLINE"],
  ["NLE_UPDATE_ResourceBusy", "NLE_UPDATE_BUSY"],
  ["REELS_UPDATE_ResourceBusy", "NLE_UPDATE_BUSY"]
]);
function payload(code, body) {
  if (body.startsWith("{") && code !== "DRAFT_MEDIA_PRESENT") {
    try {
      return JSON.parse(body);
    } catch {
      return;
    }
  }
  switch (code) {
    case "REELS_SIDECAR_MISSING":
      return { hashes: body.split(",") };
    case "NLE_SAVE_OTHER_VERSION":
      return { contentId: body };
    case "MEDIA_GRANT_CONTENT_CHANGED":
    case "MEDIA_GRANT_CHANGED":
      return { file: body };
    case "DRAFT_MEDIA_PRESENT":
      try {
        return JSON.parse(body);
      } catch {
        return;
      }
    case "REELS_DOCUMENT_COPY_BUSY": {
      const match = /^(.+?) has the same project identity as (.+?), which this window is saving now/u.exec(body);
      return match && { copy: match[1], original: match[2] };
    }
  }
}
function filesystem(text3) {
  const result = /0x8007([0-9a-f]{4})/iu.exec(text3);
  const n = result ? parseInt(result[1], 16) : Number(/\(os error (\d+)\)/u.exec(text3)?.[1]);
  if ([112, 39, 28].includes(n)) return "FS_DISK_FULL";
  if ([32, 33].includes(n)) return "FS_IN_USE";
  if ([5, 13, 1, 30, 19].includes(n)) return "FS_PERMISSION_DENIED";
  if ([2, 3, 21, 15, 53, 55, 64, 67].includes(n)) return "FS_NOT_FOUND";
  if (n === 206) return "FS_PATH_TOO_LONG";
  if (n === 123 || n === 161) return "FS_INVALID_PATH";
  if (Number.isFinite(n)) return "FS_IO_ERROR";
}
function legacy(text3, command) {
  if (/^cancelled$|^canceled$/i.test(text3)) return { code: "CANCELLED" };
  if (/^(Unknown NLE job|job .*not found|JOB_NOT_FOUND)\b/i.test(text3)) return { code: "JOB_LOST" };
  if (text3 === "Audio events model is busy") return { code: "AUDIO_EVENTS_MODEL" };
  if (text3.startsWith("Keyframe decode failed")) return { code: "SOURCE_ANALYSIS_CALIBRATION_FAILED" };
  const literal = registered(text3) ?? literals.get(text3);
  if (literal) return { code: literal };
  if (/^(?:NLE|REELS)_UPDATE_Core\(Gated\b/.test(text3)) return { code: "NLE_UPDATE_WINDOW_OWNER_FROZEN" };
  const grant = /(?:^|: )(MEDIA_GRANT_BUSY|MEDIA_GRANT_CAPACITY)(?=:|$)/.exec(text3);
  if (grant) return { code: grant[1] };
  const prefix2 = /^([A-Z][A-Za-z0-9_]+)(?::\s*|(?=\{))/u.exec(text3);
  const code = registered(prefix2?.[1]);
  if (prefix2 && code) {
    const body = text3.slice(prefix2[0].length);
    const cause = code === "NLE_RECOVERY_SET_ASIDE_FAILED" ? registered(body) : void 0;
    return { code, params: payload(code, body), cause: cause ?? filesystem(text3) };
  }
  const missing = /^Command ([a-z0-9_]+) not found$/.exec(text3)?.[1];
  if (missing && (!command || command === missing)) {
    if (missing.startsWith("sclyp_account_")) return { code: "ACCOUNT_NOT_CONFIGURED" };
    return { code: "IPC_COMMAND_MISSING", params: { command: missing } };
  }
  if (/\bis not allowed by (?:the )?ACL\b|not allowed on window|not allowed\. Permissions associated/i.test(text3)) return { code: "ACCESS_DENIED" };
  return { code: filesystem(text3) ?? "INTERNAL", params: { command } };
}
function fromWire(value, ref, depth) {
  if (!object(value)) return;
  const code = registered(value.code);
  if (!code) return;
  return new AppError(
    code,
    paramsFor(code, value.params),
    validRef(value.ref) ? value.ref : ref,
    depth < 2 ? fromWire(value.cause, ref, depth + 1) : void 0
  );
}
function asAppError(value, command) {
  if (value instanceof AppError && registered(value.code) === value.code && validRef(value.ref)) return value;
  const ref = reference();
  try {
    const structured = fromWire(value, ref, 0);
    if (structured) return structured;
    const text3 = (value instanceof Error ? value.message : typeof value === "string" ? value : "").trim().replace(/^Error:\s*/u, "");
    const { code, params, cause } = legacy(text3, command);
    const error = new AppError(code, paramsFor(code, params), ref, cause ? new AppError(cause, void 0, ref) : void 0);
    details.set(error, text3);
    return error;
  } catch {
    return new AppError("INTERNAL", paramsFor("INTERNAL", { command }), ref);
  }
}

init_core();

init_core();
var RECIPE_RUN_MARKS = ["ok", "failed", "skipped", "n/a", "approved"];
var RECIPE_RUN_LIMITS = Object.freeze({ runs: 500, items: 300, evidence: 8, note: 500, file: 500, quote: 1e3 });
var KEPT2 = Symbol("sclyp.recipe-runs.kept");
var STATES = ["open", ...RECIPE_RUN_MARKS];

var RECIPE_WRITE_ATTEMPTS = 3;
var isStoreConflict = (error) => asAppError(error).code === "RECIPE_STORE_CONFLICT";
function recipeNativeError(error) {
  if (error instanceof RecipeError) return error;
  const failure2 = asAppError(error);
  return failure2.code.startsWith("RECIPE_") ? new RecipeError(failure2.code, failure2.code, failure2) : error;
}
var native = async (run) => {
  try {
    return await run();
  } catch (error) {
    throw recipeNativeError(error);
  }
};
var writeQueue = Promise.resolve();
var queueRecipeWrite = (run) => {
  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => {
  });
  return next;
};
var storeListeners =  new Set();
var notify = (listeners) => {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (error) {
      console.error(error);
    }
  }
};
var loadRecipeStoreFrom = async (host) => loadRecipeStore(await native(() => host.readStore()));
function writeRecipeImport(host, apply) {
  return queueRecipeWrite(async () => {
    for (let attempt = 1; ; attempt++) {
      const store = await loadRecipeStoreFrom(host);
      const plan = apply(store);
      if (plan.folders) {
        try {
          await host.writeFolders(serializeRecipeFolders(plan.folders), store.foldersRevision);
        } catch (error) {
          if (isStoreConflict(error) && attempt < RECIPE_WRITE_ATTEMPTS) continue;
          if (isStoreConflict(error)) throw new RecipeError("RECIPE_REVISION_CONFLICT", "The folders kept changing while the import was written; try again");
          throw recipeNativeError(error);
        }
      }
      const written = [];
      for (const entry of plan.created) {
        try {
          await host.writeRecipe(entry.recipe.id, assertRecipeWritable(entry.recipe), "absent", serializeRecipeHistoryEntry(entry.history));
          written.push(entry.recipe.slug);
        } catch (error) {
          if (plan.folders || written.length) notify(storeListeners);
          const cause = recipeNativeError(error);
          const why = cause instanceof Error ? cause.message : String(cause);
          throw new RecipeError("RECIPE_IMPORT_PARTIAL", `Imported ${written.length} of ${plan.created.length} recipes (${written.join(", ") || "none"})${plan.folders ? " and the folders" : ""}; ${entry.recipe.slug} and the rest were not written: ${why}`);
        }
      }
      notify(storeListeners);
      return plan;
    }
  });
}

var requestCodes = [
  "SHOP_SESSION",
  "SHOP_ACCESS",
  "SHOP_FORBIDDEN",
  "SHOP_PAYMENT_REQUIRED",
  "SHOP_NOT_FOUND",
  "SHOP_LIMIT",
  "SHOP_INVALID",
  "SHOP_HANDLE_TAKEN",
  "SHOP_CONFLICT",
  "SHOP_UNAVAILABLE",
  "SHOP_BUSY",
  "SHOP_TIMEOUT"
];
var ShopRequestError = class _ShopRequestError extends Error {
  code;
  constructor(code) {
    super(code);
    this.code = code;
  }
  static fromReply(value) {
    return new _ShopRequestError(requestCodes.find((code) => value === code) ?? "SHOP_UNAVAILABLE");
  }
};
var officialAuthor = { id: "sclyp", name: "Sclyp", handle: "sclyp" };
var builtIn = [
  ["talk", "talk", "9:16", 10, 3, 4, "Акцент на слове", "Подсветите ключевое слово маркером, вынесите его в отдельную строку или добавьте вывод под фразой."],
  ["bold", "reels", "9:16", 10, 3, 5, "Крупный текст", "Крупная надпись на чёрно-белом видео. Выберите одно слово, две строки или заголовок с пояснением."],
  ["guide", "youtube", "16:9", 13, 6, 7, "Урок по записи экрана", "Выделите действие на экране, добавьте подсказку внизу или покажите шаги списком справа."],
  ["poster", "design", "16:9", 9, 3, 4, "Анонс события", "Разместите название, дату и место на весь экран, поверх видео или одной строкой внизу."],
  ["unusual-v2", "reels", "9:16", 43, 20, 30, "Unusual V2", "Восемь фото собираются вокруг ведущего. Затем портрет сменяется коллажами на белом и кобальтовом фоне, а слова появляются в такт речи."]
];
var officialCards = builtIn.map(([key, category, format, items, variants, checks, title, description], i) => ({
  id: "sclyp-" + key,
  title,
  description,
  category,
  format,
  author: officialAuthor,
  version: 2,
  createdAt: key === "unusual-v2" ? Date.UTC(2026, 11, 30) : Date.UTC(2026, 11, 29) - i,
  items,
  checks,
  variants,
  cover: key === "unusual-v2",
  ...key === "unusual-v2" && { previewMs: 23467, mediaVersion: "58ca9bcb03360a6a2eaf5d21cc5317b0a65168c925a39f3da04fd49087fecc5e" },
  official: true,
  own: false,
  saved: false,
  following: false,
  rating: 0,
  votes: 0,
  myVote: null,
  audience: "catalog",
  status: "approved"
}));
var examples =  new Set(["sclyp-talk", "sclyp-bold", "sclyp-guide", "sclyp-poster"]);
var isListedOfficial = (card) => card.official && card.audience === "catalog" && card.status === "approved" && !examples.has(card.id);
var listedOfficialCards = officialCards.filter(isListedOfficial);

var NLE_MCP_TOOL_NAMES = [
  "account_refresh",
  "account_status",
  "add_effect",
  "add_video_note",
  "adjust_preset_list",
  "adjust_preset_remove",
  "adjust_preset_set",
  "agent_plan",
  "agent_plan_clear",
  "agent_plan_update",
  "apply_commands",
  "audio_probe",
  "audit_cut_edges",
  "audit_layout",
  "audit_speech_cuts",
  "audit_zoom_cuts",
  "auto_reframe",
  "background_attach",
  "background_control",
  "background_status",
  "bake_track",
  "cancel_job",
  "captions_auto_place",
  "capture_frame",
  "capture_source_frame",
  "cartoon_face_anchor",
  "cartoon_face_points",
  "cartoon_face_sequence",
  "cartoon_lipsync",
  "cartoon_look_at",
  "cartoon_sfx_place",
  "check_cut_plan",
  "cover_add",
  "cover_edit",
  "cover_policy_hits",
  "cover_remove",
  "covers_list",
  "create_project",
  "delete_range",
  "diagnose",
  "discard_publication_draft",
  "dismiss_failed_publication",
  "dub_runtime_install",
  "dub_runtime_status",
  "duck_music",
  "editor_idle",
  "execute_youtube_order",
  "export_video",
  "export_video_analytics",
  "extend_clip_edge",
  "find_false_starts",
  "find_fillers",
  "find_pauses",
  "find_scene_switches",
  "find_screen_activity",
  "freeze_frame",
  "get_analytics_overview",
  "get_analytics_post_link",
  "get_analytics_refresh",
  "get_job",
  "get_publication_access",
  "get_publication_status",
  "get_recipe_performance",
  "get_state",
  "get_status",
  "get_video_performance",
  "import_media",
  "level_clips",
  "link_video_publication",
  "list_assets",
  "list_caption_models",
  "list_cover_candidates",
  "list_publication_files",
  "list_publication_folders",
  "list_publications",
  "list_publish_targets",
  "list_tracking",
  "list_youtube_orders",
  "motion_browser_install",
  "motion_browser_status",
  "motion_cleanup_masters",
  "motion_create",
  "motion_finalize",
  "motion_layout",
  "motion_list_templates",
  "motion_place",
  "motion_render_frame",
  "motion_template_import",
  "motion_template_rerender",
  "motion_update_params",
  "open_project",
  "pause",
  "place_media_motion",
  "place_tracked_graphic",
  "plan_cut_windows",
  "play",
  "playback_state",
  "policy_rules",
  "policy_runtime_install",
  "policy_runtime_status",
  "policy_scan_file",
  "prepare_publication",
  "prepare_publication_batch",
  "prepare_youtube_schedule_update",
  "prepare_youtube_tag_update",
  "prepare_youtube_thumbnail_update",
  "preview_diagnostics",
  "preview_recover",
  "preview_video",
  "problem_action",
  "pronunciation_read",
  "pronunciation_set",
  "publish_instagram_draft",
  "publish_youtube_draft",
  "qa_file",
  "query_video_analytics",
  "read_adjustments",
  "read_analytics_post_cover",
  "read_clip",
  "read_frame_plan",
  "read_journal",
  "read_presentation",
  "read_publication_frame",
  "read_recipe",
  "read_source_signal",
  "read_timeline",
  "read_tracking",
  "read_transcript",
  "read_video_evidence",
  "recipe_audit",
  "recipe_check",
  "recipe_checklist",
  "recipe_checklist_start",
  "recipe_create",
  "recipe_direct",
  "recipe_edit",
  "recipe_export",
  "recipe_folder",
  "recipe_history",
  "recipe_import",
  "recipe_layers",
  "recipe_lint",
  "recipe_place_layers",
  "recipe_plan",
  "recipe_read",
  "recipe_replay",
  "recipe_revert",
  "recipe_search",
  "recipe_shop_author",
  "recipe_shop_get",
  "recipe_shop_install",
  "recipe_shop_prepare",
  "recipe_shop_search",
  "recipe_shop_try",
  "recipe_studio",
  "recipe_studio_analyze",
  "recipe_studio_assemble",
  "recipe_studio_inspect",
  "recipe_studio_measure",
  "recipe_studio_media",
  "recipe_studio_open",
  "recipe_studio_prepare",
  "recipe_studio_preview",
  "recipe_studio_render",
  "recipe_studio_sample",
  "recipe_studio_variant",
  "recipes_list",
  "recording_cancel_request",
  "recording_mark",
  "recording_pause",
  "recording_prepare",
  "recording_result",
  "recording_resume",
  "recording_start",
  "recording_status",
  "recording_stop",
  "redo",
  "reels_cancel_job",
  "reels_captions_create",
  "reels_captions_feature_word",
  "reels_captions_style",
  "reels_captions_suggest_features",
  "reels_compare",
  "reels_create",
  "reels_dub_apply",
  "reels_dub_plan",
  "reels_export_moments",
  "reels_find_pauses",
  "reels_job_status",
  "reels_project_action",
  "reels_remove_pauses",
  "reels_scene_apply",
  "reels_scene_layout_delete",
  "reels_scene_layout_save",
  "reels_scene_layouts",
  "reels_scene_read",
  "reels_state",
  "reels_transcribe",
  "reels_transcript_case",
  "reels_transcript_replace",
  "refresh_video_analytics",
  "remove_effect",
  "remove_pauses",
  "remove_ranges",
  "rename_analytics_video",
  "request_publication_access",
  "request_publication_batch_review",
  "request_publication_review",
  "revert_edit",
  "review_finals",
  "review_sheet",
  "save_project",
  "save_project_as",
  "search_transcript",
  "seek",
  "select_clips",
  "send_support_report",
  "send_tiktok_inbox_draft",
  "separate_voice",
  "separation_runtime_install",
  "separation_runtime_status",
  "set_adjustments",
  "set_audio_filter",
  "set_canvas_aspect",
  "set_keyframes",
  "set_layout",
  "set_layout_ranges",
  "set_matte",
  "set_presentation_effect",
  "set_region_blur",
  "set_retime_style",
  "set_zoom_keyframes",
  "sfx_list",
  "sfx_place",
  "smooth_zoom_cuts",
  "source_analysis_start",
  "source_contact_sheet",
  "split_at",
  "stagger_cuts",
  "start_sclyp",
  "stream_packs",
  "sync_clips_by_audio",
  "text_behind_person",
  "track_clip",
  "tracking_models",
  "transcribe",
  "transition_at_cut",
  "undo",
  "update_cancel",
  "update_check",
  "update_install",
  "update_publication_draft",
  "update_status",
  "voice_audition",
  "voice_audition_choose",
  "voice_lines",
  "voice_lint",
  "voice_lint_set",
  "voice_listening_copy",
  "voice_redo",
  "voice_ref_list",
  "voice_ref_remove",
  "voice_ref_set",
  "wait_job",
  "wait_reels_job",
  "wait_tracking_job",
  "wait_transcription"
];

init_technique_text();
var PORTABLE_RECIPE_BYTES = 512 * 1024;
var ShopRecipeError = class extends Error {
  code;
  kind;
  step;
  constructor(code, step2, kind) {
    super(code);
    this.code = code;
    this.name = "ShopRecipeError";
    this.step = step2;
    this.kind = kind;
  }
  get issue() {
    return this.step && this.kind ? { kind: this.kind, step: this.step } : void 0;
  }
};
var itemTypes = ["step", "check", "propose", "gate", "default", "ban", "asset"];
var evidenceKinds = ["frame", "file", "revision", "tool", "quote", "note"];
var links = {
  "caption-preset": ["bold-outline", "boxed-pill", "karaoke", "word-pop", "pill-highlight", "minimal"],
  "scene-layout": ["builtin:full", "builtin:gaming", "builtin:webcam"],
  sound: [
    "tick-1",
    "tick-2",
    "multiply",
    "appear",
    "item",
    "node-up",
    "flow",
    "link",
    "magic",
    "confirm",
    "deny",
    "lock",
    "pop",
    "soft-click",
    "sfx-click",
    "tap",
    "whoosh",
    "bleep"
  ],
  "motion-template": [
    "ar-eye-hologram",
    "arrow-sketch",
    "bell-ring",
    "callout-pointer",
    "cartoon-collage-bg",
    "cartoon-cutout-head",
    "cartoon-sticker",
    "cartoon-stickman",
    "chalk-world",
    "chat-bubbles",
    "check-done",
    "confetti-burst",
    "countdown-321",
    "cross-wrong",
    "heart-burst",
    "info-big-number",
    "info-checklist",
    "info-progress",
    "info-versus",
    "light-leak",
    "lower-third-bold",
    "lower-third-clean",
    "lower-third-editorial",
    "lower-third-glass",
    "lower-third-gradient",
    "lower-third-icon",
    "lower-third-line",
    "lower-third-neon",
    "lower-third-pill",
    "lower-third-split",
    "lower-third-sticker",
    "marker-circle",
    "negative-word",
    "obs-banner-vtuber",
    "paper-sticker",
    "paper-world",
    "quote-card",
    "scene-grid-object",
    "soft-app-icon-pop",
    "soft-arc-title",
    "soft-badge-stack",
    "soft-floating-card",
    "soft-kinetic-word",
    "soft-notes-checklist",
    "soft-price-tag",
    "stat-counter",
    "steps-list",
    "studio-layer",
    "subscribe-cta",
    "system-window",
    "three-coin-jar",
    "three-infinity-loop",
    "three-title-pills",
    "title-kinetic",
    "vtuber-stage"
  ],
  "mcp-tool": NLE_MCP_TOOL_NAMES
};
function fail2(code = "invalid", kind) {
  throw new ShopRecipeError(code, void 0, kind);
}
function atRule(index, fallback, read) {
  try {
    return read();
  } catch (error) {
    if (error instanceof ShopRecipeError && !error.step)
      throw new ShopRecipeError(error.code, index + 1, error.kind ?? fallback);
    throw error;
  }
}
function fields(raw, keys) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || ![Object.prototype, null].includes(Object.getPrototypeOf(raw))) fail2();
  for (const key of Reflect.ownKeys(raw)) {
    if (typeof key !== "string" || keys && !keys.includes(key)) fail2("unsupported");
    const d = Object.getOwnPropertyDescriptor(raw, key);
    if (!d.enumerable || !("value" in d) || d.value === void 0) fail2();
  }
  return raw;
}
function list2(raw, max) {
  if (!Array.isArray(raw)) fail2();
  if (raw.length > max) fail2("size");
  if (Object.keys(raw).length !== raw.length) fail2();
  return raw;
}
function option(value, choices2, code = "invalid") {
  return choices2.find((c) => c === value) ?? fail2(code);
}
function number(value, min, max, integer2 = false) {
  if (typeof value !== "number" || !(value >= min && value <= max) || integer2 && !Number.isSafeInteger(value)) fail2();
  return value;
}
function unique2(values) {
  if (new Set(values).size !== values.length) fail2();
}
function token(value, pattern) {
  if (typeof value !== "string" || !pattern.test(value)) fail2();
  return value;
}
var size = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
var fontNames = [
  "Manrope",
  "Geologica",
  "Golos Text",
  "Inter Tight",
  "Montserrat",
  "Nunito",
  "Onest",
  "Rubik",
  "Comfortaa",
  "Dela Gothic One",
  "Oswald",
  "Rubik Mono One",
  "Russo One",
  "Tektur",
  "Unbounded",
  "Cormorant",
  "Playfair Display",
  "Yeseva One",
  "Caveat",
  "Pacifico"
];
var hex = /^#[a-f0-9]{6}$/i;
var valueKeys = /^(?:(?:room|dark|white)\.(?:contrast|exposure|highlights|saturation|shadows|temperature|tint|vignette|whites|blacks)|safe\.(?:top|left|bottom|right)|cap\.(?:[a-z]{3}|size|tracking|wordMs|x|y)|(?:sfx|music|render|fit)\.[a-z][a-zA-Z\d]{0,18}|[a-z]{3,16}\.(?:group|perVideo)|lufs|gain|peak|truePeak|peakDbtp)$/;
var phraseKeys = /^(?:fit\.(?:cap|y|face[XYWH]|[a-z]{3}Ms)|img\.(?:need|missing)|place\.transform|silhouette\.white|build\.follow|pick\.(?:needs|weight)|[a-z]{3,16}\.numbers)$/;
var privateKey = /(?:account|owner|token|auth|cookie|secret|password|phone|email|comment|path|cloud|project|device|upload|source|address|voice|link|url|memory|script|command|shell|session|alias|agent|server|profile|payload|eval|execute|remote|user|note|key$|id$)/i;
var wireRule = /^(?:rule-[1-9]\d{0,3}|sclyp\.studio\.source|sclyp\.direction\.(?:structure|selection|rhythm|rotation|picture|sound|review)(?:\.[1-9]\d{0,3})?)$/;
var inputSlots = /\{\{(motion|image|voice|sound|file|text|link|recipe):[1-9]\d{0,3}\}\}/g;
function mapShopSlots(text3, replace) {
  return text3.replace(inputSlots, (marker2, kind) => replace(kind, marker2));
}
function inputSlot(value, kind) {
  return typeof value === "string" && value.startsWith("{{" + kind + ":") && mapShopSlots(value, () => "") === "" && value.indexOf("}}") === value.length - 2;
}
var dottedParameter = /\b(?:pick\.(?:n|seconds|weight|needs)|params\.previous|moment\.copyRange|coverage\.missing|build\.(?:item|for|follow|part)|silhouette\.white|img\.(?:missing|need))\b/g;
function isPortableFont(font2) {
  return fontNames.includes(font2);
}
function isPortableLink(kind, ref) {
  return Object.hasOwn(links, kind) && links[kind].includes(ref);
}
var toolNames = new Set(NLE_MCP_TOOL_NAMES);
var reservedOperation = /^(?:execute_youtube_order|account_refresh|export_video|publish_[a-z_]+|voice_record|start_recording)$/;
function toolNote(tool, tail) {
  const note = /^ +\(([a-zа-яё]+(?:[ -][a-zа-яё]+)*)\)(?!\s*[(\[{])/iu.exec(tail);
  if (!note) return false;
  return /(?:^| )[а-яё]{2,} [а-яё]{2,}(?: |$)/iu.test(note[1]) || tool === "find_fillers" && note[1] === "repetition" && /^ +[а-яё]{2,} +[а-яё]{2,}/iu.test(tail.slice(note[0].length));
}
function operationMention(before, after) {
  return new RegExp("^ +(?:[—–-] +)?\\p{L}{2,} +\\p{L}{2,}(?=[ .,;!?]|$)", "u").test(after) || new RegExp("(?:^|\\s)\\p{L}{2,} +\\p{L}{2,} +$", "u").test(before) && new RegExp("^(?:[.,;!?]| *$| +\\p{L}{2,}(?=[ .,;!?]|$))", "u").test(after);
}
function recipeCommand(text3) {
  const normalized = text3.normalize("NFKC");
  const extension = normalized.match(/\.(?:py|pyw|cmd|bat|ps1|exe|sh|js|mjs|cjs)\b/i)?.[0].toLowerCase();
  if (extension) return { extension };
  if (/(?:\x60{3}|\$\(|\b(?:powershell|curl|wget)\b|["'](?:arguments|args|tool_calls?|permissions?)["']\s*:)/i.test(normalized))
    return {};
  for (const match of normalized.matchAll(/\b(?:mcp__sclyp__)?([a-z][a-z0-9_]+)\b/gi)) {
    const tool = match[1].toLowerCase();
    const reserved = reservedOperation.test(tool);
    if (!toolNames.has(tool)) {
      if (reserved) return {};
      continue;
    }
    const tail = normalized.slice(match.index + match[0].length);
    if (/^\s*(?:\(|\{(?!\{))/.test(tail)) {
      if (!toolNote(tool, tail)) return { tool };
    } else if (reserved && !operationMention(normalized.slice(0, match.index), tail)) return { tool };
  }
}
function timedCaptions(value) {
  return value.split(";").every((line) => {
    const parts = line.split("|");
    if (parts.length < 2 || parts.length > 3 || !/^\d{1,8}-\d{1,8}$/.test(parts[0])) return false;
    if (parts.length === 3 && !/^-?\d{1,5},-?\d{1,5}$/.test(parts[2])) return false;
    return parts[1].split(/[ /]/).every((word) => /^\{\{text:[1-9]\d{0,3}\}\}@\d{1,8}$/.test(word));
  });
}
function prose(value, max, multiline = false) {
  if (typeof value !== "string" || !value.trim() || value.length > 2 * max || Array.from(value).length > max || /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\p{Cf}\p{Cs}]/u.test(value) || !multiline && /[\n\u2028\u2029]/u.test(value)) fail2();
  if (mapShopSlots(value, () => "").includes("{{")) fail2("unsupported");
  const text3 = value.replace(/"script"\s*:\s*"([^"\\]*)"/gi, (_, contents) => timedCaptions(contents) ? " " : fail2("unsupported")).normalize("NFKC").replace(dottedParameter, " ").replace(/[\u3002\uff61]/g, ".");
  if (recipeCommand(text3)) fail2("unsupported", "command");
  if (/[\\]|(?:^|[\s"'(«])(?:~?\/[\p{L}\d._-])|(?:^|[^\p{L}\d])(?:[a-z]:\/|\.{1,2}\/|file:)/iu.test(mapShopSlots(text3, () => "slot")) || /\.(?:mp[34]|m4[av]|h26[45])\b/iu.test(text3)) fail2("personal", "path");
  if (/@|(?:^|[^\p{L}\d])(?:www\.|(?:https?|blob|data|mailto|javascript|tg|sclyp):)/iu.test(text3) || /[\p{L}\d_-]\.[\p{L}]{2,}(?![\p{L}\d_-])|(?:\+\d[\d() -]{7,18}\d|\b\d{9,15}\b)/iu.test(text3)) fail2("personal", "contact");
  if (/["'](?:path|filePath|device|account|token|session|secret|password|email|userId|projectId|upload|command|script|accountId|profileId|videoId|targetId|channelId|publicationId|deviceId|voiceRef|operationId|accessToken|refreshToken)["']\s*:/i.test(text3) || /\b(?:voiceover-|voiceLines\b|voiceRef\b|deviceId\b|mediaId\b|assetId\b|projectPath\b|recipe-runs\b|exportEvidence\b|teleprompterText\b|authorization\b|bearer\s)/i.test(text3) || /\b(?:[a-f\d]{32,}|[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})\b/i.test(text3)) fail2("personal", "content");
  if (/<\/?[a-z][^>]*>/i.test(text3)) fail2("unsupported", "content");
  return value;
}
var editableLayers = ["camera", "titles", "graphics", "matte", "transition", "sound", "music", "speed", "cut"];
var directions = ["intent", "avoid", "keep", "adapt", "enter", "accent", "exit"];
var triple = /^\d(?:\.\d{1,18})?(?:,\d(?:\.\d{1,18})?){2}$/;
function technique(p) {
  const base = ["group", "variant", "anchor", "layers", "animation", "zone", "enter", "exit", "zoom", "accent"];
  fields(p, [...base.map((k) => "tech." + k), ...directions.map((k) => "tech.direction." + k)]);
  const layers2 = token(p["tech.layers"], /^[a-z]+(?:,[a-z]+){0,8}$/).split(",");
  unique2(layers2);
  for (const layer2 of layers2) option(layer2, editableLayers);
  const params = {
    "tech.group": prose(p["tech.group"], 30).trim(),
    "tech.variant": prose(p["tech.variant"], 26).trim(),
    "tech.anchor": option(p["tech.anchor"], ["word", "phrase", "pause", "gesture", "action", "beat", "cut", "shot"]),
    "tech.layers": layers2.join(","),
    "tech.animation": option(p["tech.animation"], ["letters", "words", "pop", "slide", "draw", "fade", "hold", "wipe"]),
    "tech.zone": option(p["tech.zone"], ["above", "below", "left", "right", "center", "subject", "full"]),
    "tech.enter": number(p["tech.enter"], 0, 0.5),
    "tech.exit": number(p["tech.exit"], 0, 0.5)
  };
  if (layers2.includes("camera") !== Object.hasOwn(p, "tech.zoom")) fail2("dependency");
  if (layers2.includes("camera")) {
    const zoom = token(p["tech.zoom"], triple);
    for (const factor of zoom.split(",")) number(Number(factor), 1, 8);
    params["tech.zoom"] = zoom;
  }
  if (p["tech.accent"] !== void 0) params["tech.accent"] = token(p["tech.accent"], hex);
  if (directions.some((key) => Object.hasOwn(p, "tech.direction." + key))) {
    for (const name of directions) {
      const key = "tech.direction." + name;
      params[key] = prose(p[key], 200);
    }
  }
  return params;
}
function parameters(input, id2) {
  const p = fields(input), keys = Object.keys(p);
  if (keys.length > 24) fail2("size");
  const techniqueKeys = keys.filter((k) => k.startsWith("tech."));
  const result = techniqueKeys.length ? technique(Object.fromEntries(techniqueKeys.map((k) => [k, p[k]]))) : {};
  for (const key of keys) {
    if (key.startsWith("tech.")) continue;
    const v = p[key];
    switch (key) {
      case "videoFormat":
        result[key] = option(v, ["auto", "talking-head", "longform", "tutorial", "process", "atmosphere", "highlights"]);
        break;
      case "sourcePreparation":
        result[key] = option(v, ["auto", "clean", "full"]);
        break;
      case "studio.color":
        result[key] = option(v, ["auto", "source", "warm", "cool"]);
        break;
      case "studio.grade.red":
      case "studio.grade.green":
      case "studio.grade.blue": {
        const curve2 = token(v, /^\d{1,3}(?:,\d{1,3}){8}$/);
        for (const n of curve2.split(",")) number(Number(n), 0, 255);
        result[key] = curve2;
        break;
      }
      case "studio.grade.vignette": {
        const values = token(v, triple);
        for (const n of values.split(",")) number(Number(n), 0, 1);
        result[key] = values;
        break;
      }
      case "uv.width":
      case "uv.height":
        result[key] = number(v, 1, 16384, true);
        break;
      case "uv.fps":
      case "uv.rate":
        result[key] = number(v, 1, 240);
        break;
      case "uv.captionGapPx":
        result[key] = number(v, 0, 16384, true);
        break;
      case "uv.wordPx":
        result[key] = number(v, 1, 4096, true);
        break;
      case "uv.leading":
        result[key] = number(v, 0.25, 10);
        break;
      case "uv.medianSeconds":
        result[key] = number(v, 0, 86400);
        break;
      case "uv.safeX":
      case "uv.safeY": {
        const range = token(v, /^\d{1,5}[–-]\d{1,5}$/);
        const [start, end] = range.split(/[–-]/).map(Number);
        if (start >= end || end > 16384) fail2();
        result[key] = range;
        break;
      }
      case "uv.music":
        if (typeof v !== "boolean") fail2();
        result[key] = v;
        break;
      case "uv.font":
      case "font":
        result[key] = option(v, fontNames, "dependency");
        break;
      case "uv.bold":
      case "uv.regular":
      case "fontWeight":
        result[key] = number(v, 100, 900, true);
        break;
      case "uv.accent":
      case "uv.paper":
      case "uv.ink":
      case "accentColor":
      case "baseColor":
      case "negationColor":
      case "color":
      case "background":
      case "accent":
        result[key] = token(v, hex);
        break;
      case "nle.exposure":
      case "nle.brightness":
      case "nle.contrast":
      case "nle.highlights":
      case "nle.shadows":
      case "nle.whites":
      case "nle.blacks":
      case "nle.saturation":
      case "nle.vibrance":
      case "nle.temperature":
      case "nle.tint":
      case "nle.fade":
      case "nle.vignette":
      case "nle.sharpness":
        result[key] = number(v, -100, 100);
        break;
      case "nle.grainAmount":
      case "nle.grainSize":
        result[key] = number(v, 0, 100);
        break;
      case "template":
        result[key] = inputSlot(v, "motion") ? v : option(v, links["motion-template"], "dependency");
        break;
      case "art":
      case "content":
      case "layout":
      case "scheme":
      case "style":
      case "wave":
        result[key] = prose(v, 200);
        break;
      case "direction.maxConsecutive":
        if (id2 !== "sclyp.direction.rotation") fail2();
        result[key] = number(v, 1, Number.MAX_SAFE_INTEGER, true);
        break;
      case "direction.minAccentGapUs":
        if (id2 !== "sclyp.direction.rhythm") fail2();
        result[key] = number(v, 0, Number.MAX_SAFE_INTEGER, true);
        break;
      case "direction.sfxIntroUs":
      case "direction.quietTailUs":
      case "direction.minSfxGapUs":
      case "direction.soundId":
        if (id2 !== "sclyp.direction.sound") fail2();
        result[key] = key === "direction.soundId" ? option(v, links.sound, "dependency") : number(v, 0, Number.MAX_SAFE_INTEGER, true);
        break;
      case "soundId":
        result[key] = option(v, links.sound, "dependency");
        break;
      case "fromUs":
      case "endUsExclusive":
        result[key] = number(v, 0, Number.MAX_SAFE_INTEGER, true);
        break;
      case "after":
        result[key] = option(v, ["none"]);
        break;
      case "unit":
        result[key] = option(v, ["text-group"]);
        break;
      case "fontSize":
      case "width":
      case "height":
      case "w":
      case "h":
      case "x":
      case "y":
      case "scale":
      case "zoom":
      case "gap":
      case "fps":
      case "durationMs":
      case "fadeMs":
      case "speed":
      case "volume":
      case "gainDb":
      case "opacity":
      case "padding":
      case "radius":
      case "size":
      case "maxWords":
      case "lines":
        result[key] = number(v, -1e6, 1e6);
        break;
      case "slot":
        result[key] = option(v, ["logo", "text", "title", "picture", "image", "clip", "audio", "voice", "music"]);
        break;
      case "required":
        if (typeof v !== "boolean") fail2();
        result[key] = v;
        break;
      case "build.item":
      case "build.for":
        result[key] = token(v, wireRule);
        break;
      case "pick.n":
      case "build.part":
        result[key] = number(v, 0, 1e3, true);
        break;
      case "music.belowVoiceLu":
      case "music.belowVoiceDb":
      case "music.belowVoiceBy":
        result[key] = number(v, -120, 120);
        break;
      case "pick.seconds":
        result[key] = number(v, 0, 86400);
        break;
      case "previous":
        result[key] = inputSlot(v, "recipe") ? v : fail2("dependency");
        break;
      case "font.hand":
      case "font.head":
      case "font.number":
      case "font.text":
        result[key] = inputSlot(v, "text") ? v : option(v, fontNames, "dependency");
        break;
      case "color.black":
      case "color.red":
      case "color.white":
        result[key] = token(v, hex);
        break;
      case "sfx.card":
      case "sfx.object":
      case "sfx.small":
      case "sfx.start":
      case "sfx.file":
        result[key] = inputSlot(v, "sound") ? v : option(v, links.sound, "dependency");
        break;
      default:
        if (!privateKey.test(key) && valueKeys.test(key) && typeof v === "number") result[key] = number(v, -1e6, 1e6);
        else if (!privateKey.test(key) && phraseKeys.test(key)) result[key] = prose(v, 200);
        else fail2(/(?:file|path|asset|sound|voice|studio\.|source|media|url|link|token|secret)/i.test(key) ? "dependency" : "unsupported");
    }
  }
  if (["soundId", "fromUs", "endUsExclusive", "after", "unit"].some((key) => Object.hasOwn(p, key)) && (!result.soundId || typeof result.fromUs !== "number" || typeof result.endUsExclusive !== "number" || result.endUsExclusive <= result.fromUs)) fail2("dependency");
  return result;
}
var pose = "x y scale angle opacity";
var ink = "color glow shadow";
var tile = "width height " + ink + " outline outlineColor fill";
var layerFields = {
  text: tile + " slot sign steps staggerUs font weight align personOnly arc tracking unit motion distance motionBlur",
  badge: "width height " + ink + " slot sign font weight align background radius pixelSize",
  image: "width height slot fit radius",
  grid: "width height " + ink + " slot rows columns inactiveColor gap radius play",
  ellipse: tile,
  rect: tile + " radius gradient",
  line: ink + " points strokeWidth radius",
  silhouette: "color edgeColor pixelSize",
  flash: "width height color"
};
var choices = {
  ease: ["linear", "smooth", "in", "out", "back", "hold"],
  space: ["screen", "source"],
  font: fontNames,
  unit: ["word", "letter", "line"],
  fit: ["cover", "contain"],
  align: ["left", "center", "right"],
  motion: ["up", "down", "left", "right", "arc", "zoom", "stretch", "flip", "none"],
  sign: ["inline", "only"]
};
function geometry(raw, names, duration) {
  const record3 = fields(raw, names.split(" "));
  for (const [key, v] of Object.entries(record3)) {
    if (Object.hasOwn(choices, key)) option(v, choices[key]);
    else switch (key) {
      case "kind":
      case "slot":
      case "points":
      case "keyframes":
        break;
      case "color":
      case "gradient":
      case "edgeColor":
      case "outlineColor":
      case "inactiveColor":
      case "background":
        token(v, hex);
        break;
      case "play":
      case "behindPerson":
      case "personOnly":
        if (typeof v !== "boolean") fail2();
        break;
      case "startUs":
      case "endUs":
      case "atUs":
      case "enterUs":
      case "exitUs":
      case "staggerUs":
        number(v, 0, duration, true);
        break;
      case "columns":
      case "rows":
        number(v, 1, 32, true);
        break;
      case "angle":
        number(v, -1080, 1080);
        break;
      case "weight":
        number(v, 100, 900, true);
        break;
      case "steps":
        number(v, 0, 255, true);
        break;
      case "x":
      case "y":
        number(v, -2, 3);
        break;
      case "width":
      case "height":
        number(v, 1e-3, 4);
        break;
      case "scale":
        number(v, 1e-3, 8);
        break;
      case "distance":
        number(v, 0, 8);
        break;
      case "glow":
      case "shadow":
      case "blur":
        number(v, 0, 0.08);
        break;
      case "outline":
        number(v, 0, 0.1);
        break;
      case "radius":
        number(v, 0, 0.5);
        break;
      case "strokeWidth":
        number(v, 1e-4, 0.2);
        break;
      case "pixelSize":
        number(v, 5e-3, 0.25);
        break;
      case "arc":
        number(v, -1, 1);
        break;
      case "tracking":
        number(v, -0.3, 1);
        break;
      case "gap":
        number(v, 0, 0.9);
        break;
      case "headroom":
        number(v, 0, 0.4);
        break;
      case "opacity":
      case "motionBlur":
      case "fill":
      case "progress":
        number(v, 0, 1);
        break;
      default:
        fail2("unsupported");
    }
  }
  return record3;
}
function frames(raw, names, start, end, camera2 = false) {
  if (raw === void 0) return;
  const keys = list2(raw, 128);
  if (!keys.length) fail2();
  let next = start;
  for (const key of keys) {
    const k = geometry(key, "atUs ease " + names, end);
    next = number(k.atUs, next, end, true) + 1;
    if (camera2) {
      number(k.x, 0, 1);
      number(k.y, 0, 1);
      number(k.scale, 1, 8);
      number(k.angle, -1080, 1080);
    }
  }
}
function layout(raw) {
  const l = fields(raw, ["version", "durationUs", "needsMask", "camera", "stage", "layers"]);
  const duration = number(l.durationUs, 1, Number.MAX_SAFE_INTEGER, true);
  if (l.version !== 1) fail2("unsupported");
  frames(l.camera, "x y scale angle headroom", 0, duration, true);
  frames(l.stage, pose, 0, duration);
  const layers2 = list2(l.layers, 96);
  if (!layers2.length && !l.camera) fail2();
  let mask2 = false, cells = 0;
  for (const layer2 of layers2) {
    const kind = option(fields(layer2).kind, Object.keys(layerFields));
    const names = "kind startUs endUs space behindPerson enterUs exitUs blur keyframes " + pose + " " + layerFields[kind];
    const item = geometry(layer2, names, duration);
    const start = number(item.startUs, 0, duration, true), end = number(item.endUs, start + 1, duration, true);
    if (Number(item.enterUs ?? 0) + Number(item.exitUs ?? 0) > end - start) fail2();
    if (item.behindPerson && (item.personOnly || kind === "silhouette")) fail2();
    mask2 ||= Boolean(item.personOnly || item.behindPerson || kind === "silhouette");
    frames(item.keyframes, pose + " progress blur" + (["text", "badge", "rect", "ellipse"].includes(kind) ? " fill" : ""), start, end);
    if (kind !== "silhouette" && kind !== "line" && kind !== "flash") {
      number(item.width, 1e-3, 4);
      if (kind !== "text") number(item.height, 1e-3, 4);
    }
    if (kind === "line") {
      const points = list2(item.points, 128);
      if (points.length < 2) fail2();
      for (const p of points) {
        const point = fields(p, ["x", "y"]);
        number(point.x, -2, 3);
        number(point.y, -2, 3);
      }
    }
    if (kind === "grid") cells += number(item.rows, 1, 32, true) * number(item.columns, 1, 32, true);
    if (kind === "image") token(item.slot, /^image[1-9]\d?$/);
    if (kind === "text" || kind === "badge" || kind === "grid") {
      const percent = typeof item.slot === "string" && /^percent(?:[2-9]|[1-9]\d)?$/.test(item.slot);
      if (!percent) {
        if (item.sign !== void 0) fail2();
        token(item.slot, kind === "grid" ? /^count[1-9]\d?$/ : kind === "text" ? /^text[1-9]\d?$/ : /^badge[1-9]\d?$/);
      }
      if (item.steps !== void 0 && !item.staggerUs) fail2();
    }
  }
  if (cells > 4096 || size(l) > 65536) fail2("size");
  if (l.needsMask !== mask2) fail2("dependency");
  return JSON.parse(JSON.stringify(l));
}
function step(raw, index) {
  const p = fields(raw, ["id", "stage", "type", "order", "text", "section", "reason", "params", "links", "check", "layout"]);
  const id2 = token(p.id, wireRule);
  const item = {
    id: id2,
    type: option(p.type, itemTypes),
    stage: token(p.stage, /^[a-z][a-z0-9-]{0,31}$/),
    order: number(p.order, index, index, true),
    text: prose(p.text, 2e3, true),
    links: list2(p.links, 16).map((link) => {
      const ref = fields(link, ["kind", "ref"]);
      const kind = option(ref.kind, Object.keys(links), "dependency");
      return atRule(index, kind === "mcp-tool" ? "tool" : "asset", () => ({ kind, ref: option(ref.ref, links[kind], "dependency") }));
    })
  };
  if (p.section !== void 0) item.section = prose(p.section, 60);
  if (p.reason !== void 0) item.reason = prose(p.reason, 1e3, true);
  if (p.params !== void 0) item.params = atRule(index, "settings", () => parameters(p.params, id2));
  if (p.check !== void 0) {
    const c = fields(p.check, ["text", "evidence"]);
    const evidence = list2(c.evidence, evidenceKinds.length).map((v) => option(v, evidenceKinds));
    unique2(evidence);
    item.check = { text: prose(c.text, 500, true), evidence };
  }
  if (id2 === "sclyp.studio.source" && (item.type !== "default" || !item.params?.videoFormat || !item.params.sourcePreparation)) fail2();
  if (id2.startsWith("sclyp.direction.") && (item.type !== "propose" || !item.check)) fail2("invalid", "settings");
  if (item.type === "asset" && !item.links.some((l) => l.kind !== "mcp-tool") && !item.params?.slot && !item.params?.template && !item.params?.["build.for"] && !Object.keys(item.params ?? {}).some((k) => k.startsWith("sfx.")) && !/\{\{(?:motion|image|sound|voice|file):\d+\}\}/.test(item.text)) fail2("dependency", "asset");
  if (item.params?.["tech.group"]) {
    if (item.type !== "step" || !item.check) fail2("dependency", "settings");
    const group = String(item.params["tech.group"]), variant = String(item.params["tech.variant"]);
    if (group.length > 30 || variant.length > 26) fail2("invalid", "settings");
    if (hasTechniqueExampleReference(item.text + " " + item.check.text) || hasTechniqueExampleReference(group + " " + variant) || directions.some((key) => hasTechniqueExampleReference(String(item.params["tech.direction." + key] ?? ""))))
      fail2("dependency", "example");
    if (p.layout !== void 0) item.layout = atRule(index, "settings", () => layout(p.layout));
  } else if (p.layout !== void 0) fail2("dependency", "settings");
  return item;
}
function parsePortableRecipe(input) {
  const root = fields(input, ["schema", "stages", "items"]);
  if (root.schema !== 1) fail2("unsupported");
  const stages = list2(root.stages, 24).map((raw, order) => {
    const p = fields(raw, ["id", "title", "order"]);
    return { id: token(p.id, /^[a-z][a-z0-9-]{0,31}$/), title: prose(p.title, 60), order: number(p.order, order, order, true) };
  });
  unique2(stages.map((s) => s.id));
  const items = [], variants =  new Set();
  const byId2 =  new Map();
  let bytes = size(stages);
  for (const raw of list2(root.items, 1e3)) {
    const item = atRule(items.length, "content", () => step(raw, items.length));
    if (!stages.some((s) => s.id === item.stage)) throw new ShopRecipeError("dependency", item.order + 1, "settings");
    if (byId2.has(item.id)) throw new ShopRecipeError("invalid", item.order + 1, "settings");
    byId2.set(item.id, item);
    if (item.params?.["tech.group"]) {
      const key = JSON.stringify([item.params["tech.group"], item.params["tech.variant"]]);
      if (variants.has(key)) throw new ShopRecipeError("invalid", item.order + 1, "settings");
      variants.add(key);
    }
    bytes += size(item);
    if (bytes > PORTABLE_RECIPE_BYTES) fail2("size");
    items.push(item);
  }
  if (!items.length) fail2("empty");
  for (const item of items) {
    const build = item.params?.["build.item"], owner = item.params?.["build.for"];
    if (build && byId2.get(String(build))?.params?.["build.for"] !== item.id || owner && (owner === item.id || !byId2.get(String(owner))?.params?.["build.item"]) || item.params?.["build.part"] !== void 0 && !owner)
      throw new ShopRecipeError("dependency", item.order + 1, "settings");
  }
  const recipe = { schema: 1, stages, items };
  if (size(recipe) > PORTABLE_RECIPE_BYTES) fail2("size");
  return recipe;
}
function portableStats(recipe) {
  return {
    items: recipe.items.length,
    checks: recipe.items.filter((item) => item.check).length,
    variants: recipe.items.filter((item) => item.params?.["tech.variant"]).length
  };
}

var utf8 = new TextEncoder();
function spareRowBytes(row) {
  return 131072 - utf8.encode(JSON.stringify(row)).length;
}
var photoRow = (author, value) => ({
  author_id: author,
  kind: "photo",
  value,
  revision: Number.MAX_SAFE_INTEGER,
  status: "approved",
  updated_at: Number.MAX_SAFE_INTEGER
});
var sampleId = "00000000-0000-4000-8000-000000000000";
var jpegBudget = (remaining) => Math.max(0, Math.floor(remaining / 4) * 3);
var avatarBytes = jpegBudget(spareRowBytes(photoRow(sampleId, "")));
var partBytes = Math.floor(spareRowBytes({ post_id: sampleId, part: 0, body: "" }) / 2);
var maxRecipeParts = Math.ceil(PORTABLE_RECIPE_BYTES / (partBytes - 3));
var marker = (count) => `parts:v1:${count}`;
var coverBudget = jpegBudget(spareRowBytes({ post_id: sampleId, recipe: marker(maxRecipeParts), jpeg: "" }));
function coverBytes(recipe) {
  return utf8.encode(recipe).length > PORTABLE_RECIPE_BYTES ? -1 : coverBudget;
}

init_techniques();
function reject(code) {
  throw new ShopRecipeError(code);
}
function failure(error) {
  if (error instanceof ShopRecipeError) return error.code;
  if (error instanceof RecipeError) {
    if (error.code === "RECIPE_LIMIT") return "size";
    if (error.code === "RECIPE_PARENT_MISSING" || error.code === "RECIPE_STUDIO_INVALID") return "dependency";
    if (error.code === "RECIPE_IMPORT_PARTIAL" || error.code === "UNAVAILABLE") return "unavailable";
  }
  return "invalid";
}
async function storeHost(provided, guard) {
  const host = provided ?? (await Promise.resolve().then(() => (init_library_host(), library_host_exports))).nleRecipeLibraryHost();
  if (!host) return reject("unavailable");
  const check = async () => {
    if (guard && !await guard()) reject("unavailable");
  };
  return {
    readStore: async () => {
      await check();
      const files = await host.readStore();
      await check();
      return files;
    },
    writeRecipe: async (id2, json, expected, line) => {
      if (expected !== "absent") reject("invalid");
      await check();
      return host.writeRecipe(id2, json, "absent", line);
    },
    readHistory: async () => reject("unsupported"),
    writeFolders: async () => reject("unsupported")
  };
}
async function readLibrary(host) {
  try {
    return await loadRecipeStoreFrom(await storeHost(host));
  } catch {
    return reject("unavailable");
  }
}
function common2(store) {
  return store.recipes.find((e) => e.recipe.slug === RECIPE_COMMON_SLUG);
}
function version(entry, store, payload2) {
  const signature = (e) => [e.recipe.id, e.recipe.revision, e.fileRevision];
  const chain = [signature(entry)];
  let parent = entry.recipe.extends;
  while (parent && chain.length <= RECIPE_LIMITS.extendsDepth) {
    const e = store.recipes.find((e2) => e2.recipe.id === parent);
    if (!e || e.recipe.slug === RECIPE_COMMON_SLUG) break;
    chain.push(signature(e));
    parent = e.recipe.extends;
  }
  return recipeSha256(recipeCanonicalJson([chain, payload2 ?? null]));
}
function known(object3, step2) {
  if (recipeUnknownKeys(object3).length) throw new ShopRecipeError("unsupported", step2, "settings");
}
function transferableId(item, order) {
  if (item.id === "sclyp.studio.source") return item.id;
  if (item.id.startsWith("sclyp.direction.")) {
    const [, , topic, key] = item.id.split(".");
    return "sclyp.direction." + topic + (key === void 0 ? "" : "." + (order + 1));
  }
  return "rule-" + (order + 1);
}
function dependency(link) {
  const ref = link.ref.trim();
  switch (link.kind) {
    case "motion-template":
      return "motion";
    case "voice-preset":
      return "voice";
    case "sound":
      return "sound";
    case "recipe":
      return "recipe";
    case "external":
      if (/^https?:\/\/[^\s]+$/i.test(ref)) return "link";
      if (/\.(?:png|jpe?g|webp)$/i.test(ref)) return "image";
      if (/\.(?:wav|mp3|flac|aac)$/i.test(ref)) return "sound";
      if (/\.(?:mp4|mkv|mov|webm)$/i.test(ref)) return "file";
      return null;
    default:
      return null;
  }
}
function substitutions(replacements) {
  const keys = [...replacements.keys()].filter((s) => s.length >= 3 && (/[._-]/.test(s) || replacements.get(s)?.startsWith("{{"))).sort((a, b) => b.length - a.length).map((key) => key.replace(/[.*+?^$()|[\]\\]/g, "\\$&"));
  const pattern = keys.length ? new RegExp("(^|[^\\p{L}\\p{N}_-])(" + keys.join("|") + ")(?=$|[^\\p{L}\\p{N}_-])", "gu") : null;
  return (text3) => pattern ? text3.replace(pattern, (_, prefix2, key) => prefix2 + replacements.get(key)) : text3;
}
var localPath = /[\\]|(?:^|[\s"'(])(?:[a-z]:\/|file:|~?\/[^\s/]|\.{1,2}\/)/iu;
var documentRef = /\.(?:md|json|txt|csv|ya?ml|toml|docx?)\b/i;
function checkRuleDependencies(rules, findings) {
  for (const [index, item] of rules.entries()) {
    const step2 = index + 1;
    const text3 = [item.text, item.reason, item.check?.text, item.section];
    for (const [key, value] of Object.entries(item.params ?? {})) {
      if (typeof value === "string" && !key.startsWith("studio.layout.")) text3.push(value);
    }
    let command, link;
    for (const [i, ref] of item.links.entries()) {
      if (ref.kind !== "external") continue;
      command = recipeCommand(ref.ref);
      if (command) {
        link = i + 1;
        break;
      }
    }
    for (const value of text3) {
      if (command) break;
      if (value) command = recipeCommand(value);
    }
    if (command) {
      findings.push({ step: step2, kind: "command", code: link ? "dependency" : "unsupported", ...command, ...link && { link } });
      continue;
    }
    if (text3.some((t) => t && localPath.test(t))) {
      findings.push({ step: step2, kind: "path", code: "personal" });
      continue;
    }
    const doc = item.links.findIndex((l) => l.kind === "external" && documentRef.test(l.ref));
    const document2 = doc >= 0 ? item.links[doc].ref : text3.find((t) => t && documentRef.test(t));
    if (document2) {
      findings.push({
        step: step2,
        kind: "document",
        code: "dependency",
        ...doc >= 0 && { link: doc + 1 },
        extension: document2.match(documentRef)[0].toLowerCase()
      });
      continue;
    }
    const tool = item.links.findIndex((l) => l.kind === "mcp-tool" && !isPortableLink(l.kind, l.ref));
    if (tool >= 0) findings.push({ step: step2, kind: "tool", code: "dependency", link: tool + 1 });
  }
  if (!findings.length) return;
  const rank = (f) => f.kind === "command" && f.extension ? 0 : f.tool ? 1 : f.kind === "command" ? 2 : f.kind === "path" ? 3 : f.kind === "document" ? 4 : 5;
  findings.sort((a, b) => rank(a) - rank(b));
  const first = findings[0];
  throw new ShopRecipeError(first.code, first.step, first.kind);
}
function parameterSlot(key, value) {
  if (key === "template" && !isPortableLink("motion-template", value)) return "motion";
  if (key.startsWith("font.") && !isPortableFont(value)) return "text";
  if (key === "previous") return "recipe";
  if (key.startsWith("sfx.") && !isPortableLink("sound", value)) return "sound";
}
function slotAllocator(counts) {
  const slots =  new Map();
  return (kind, ref) => {
    const key = kind + "\n" + ref;
    const seen = slots.get(key);
    if (seen) return seen;
    const index = counts[kind] = (counts[kind] ?? 0) + 1;
    const marker2 = "{{" + kind + ":" + index + "}}";
    slots.set(key, marker2);
    return marker2;
  };
}
function numberPublishedInputs(items) {
  const assign = slotAllocator({});
  const renumber = (value) => mapShopSlots(value, assign);
  for (const rule of items) {
    rule.text = renumber(rule.text);
    if (rule.section !== void 0) rule.section = renumber(rule.section);
    if (rule.reason !== void 0) rule.reason = renumber(rule.reason);
    if (rule.check) rule.check.text = renumber(rule.check.text);
    if (rule.params) {
      for (const key of Object.keys(rule.params).sort()) {
        const value = rule.params[key];
        if (typeof value === "string") rule.params[key] = renumber(value);
      }
    }
  }
}
function projection(rules, chain, transfer) {
  const refs =  new Map();
  const identities =  new Map();
  rules.forEach((rule, order) => {
    const id2 = transferableId(rule, order);
    if (refs.has(rule.id)) throw new ShopRecipeError("dependency", order + 1, "settings");
    refs.set(rule.id, id2);
    identities.set(rule, { id: id2, order });
  });
  const slot = slotAllocator(transfer.slots);
  const marked =  new Map();
  for (const [index, item] of rules.entries()) {
    const step2 = index + 1;
    const links2 = [], required =  new Set();
    for (const link of item.links) {
      known(link, step2);
      if (isPortableLink(link.kind, link.ref)) {
        links2.push({ kind: link.kind, ref: link.ref });
        continue;
      }
      if (link.kind === "memory") {
        if (item.type === "asset" || /(?:memory|памят|пам['’]ят)/iu.test(item.text)) throw new ShopRecipeError("dependency", step2, "memory");
        transfer.omitted++;
        continue;
      }
      if (link.kind === "recipe" && (chain.has(link.ref) || /\.md(?:[:#]\d+.*)?$/i.test(link.ref))) {
        transfer.omitted++;
        continue;
      }
      const kind = dependency(link);
      if (link.kind === "mcp-tool") throw new ShopRecipeError("dependency", step2, "tool");
      if (link.kind === "external" && documentRef.test(link.ref)) throw new ShopRecipeError("dependency", step2, "document");
      if (/[\\]|^(?:[a-z]:|\/|file:)|\.\.\//i.test(link.ref)) throw new ShopRecipeError("dependency", step2, "path");
      if (!kind || !link.ref.trim()) throw new ShopRecipeError("dependency", step2, "asset");
      const marker2 = slot(kind, link.ref);
      if (refs.has(link.ref) && refs.get(link.ref) !== marker2) throw new ShopRecipeError("dependency", step2, "asset");
      refs.set(link.ref, marker2);
      required.add(marker2);
    }
    for (const [key, value] of Object.entries(item.params ?? {})) {
      if (typeof value !== "string" || value.startsWith("{{")) continue;
      const kind = parameterSlot(key, value);
      if (!kind) continue;
      const marker2 = slot(kind, value);
      if (refs.has(value) && refs.get(value) !== marker2) throw new ShopRecipeError("dependency", step2, "settings");
      refs.set(value, marker2);
    }
    marked.set(item, { links: links2, required: [...required] });
  }
  const remap = substitutions(refs);
  function scrub(value) {
    if (localPath.test(value)) reject("personal");
    return remap(mapShopSlots(value, slot)).replace(/<([\p{L}]+(?: [\p{L}]+){1,8})>/gu, "«$1»").replace(
      /(?:https?:\/\/|www\.|(?:t\.me|x\.com|instagram\.com|twitter\.com|tiktok\.com)\/)[^\s"'«»()<>]+/giu,
      (ref) => slot("link", ref)
    ).replace(/<([\p{L}]+)>@(\d{1,8})(?=[ /;|"]|$)/gu, (_, word, at) => slot("text", word) + "@" + at).replace(
      /\{\{text:\d+\}\}@\d{1,8}|(?:[\p{L}\d._%+-]+)?@[\p{L}\d_-]+(?:\.[\p{L}\d_-]+)*|@/gu,
      (ref) => ref.startsWith("{{") ? ref : slot("text", ref)
    ).replace(/\bassetId\b(?!\s*[:=]|\s+["'\w-])/gi, "идентификатор своего ресурса").replace(/\b[a-z][a-z0-9_-]+(?=\.how\b)/gi, (ref) => slot("text", ref)).replace(
      /(?:^|(?<=[\s"'«(]))(?:[\p{L}\d_-]+(?: v\d+)?\/)*[\p{L}\d_-]+\.(?:wav|mp3|flac|aac)(?=$|[\s"'»),.;!?])/giu,
      (ref) => slot("sound", ref)
    ).replace(/(?:^|(?<=[\s"'«(]))[\p{L}\d_-]+\.(?:png|jpe?g|webp)\b/giu, (ref) => slot("image", ref));
  }
  function parameter(key, value) {
    if (typeof value !== "string") return value;
    if (key === "build.item" || key === "build.for") {
      const id2 = refs.get(value);
      if (!id2 || id2.startsWith("{{")) reject("dependency");
      return id2;
    }
    const kind = parameterSlot(key, value);
    if (kind) return slot(kind, value);
    if (key.startsWith("studio.grade.") || key === "tech.zoom") return value;
    return scrub(value);
  }
  return async (item) => {
    known(item);
    if (item.check) known(item.check);
    if (item.reason?.includes(RECIPE_IMPORT_QUOTE_LABEL)) reject("personal");
    const { id: id2, order } = identities.get(item);
    const { links: links2, required } = marked.get(item);
    const params = item.params && Object.fromEntries(Object.entries(item.params).filter(([k]) => !k.startsWith("studio.layout.")).map(([k, v]) => [k, parameter(k, v)]));
    let layout2;
    if (item.params && Object.keys(item.params).some((k) => k.startsWith("studio.layout."))) {
      const { readStudioLayout: readStudioLayout2 } = await Promise.resolve().then(() => (init_studio_layout(), studio_layout_exports));
      layout2 = await readStudioLayout2(item.params);
      if (!layout2) reject("dependency");
    }
    const text3 = scrub(item.text);
    const missing = required.filter((marker2) => !text3.includes(marker2));
    return {
      id: id2,
      stage: item.stage,
      type: item.type,
      order,
      text: text3 + (missing.length ? "\nПодставьте свои значения для " + missing.join(", ") : ""),
      links: links2,
      ...item.section !== void 0 && { section: scrub(item.section) },
      ...item.reason !== void 0 && { reason: scrub(item.reason) },
      ...item.check && { check: { text: scrub(item.check.text), evidence: [...item.check.evidence] } },
      ...params && { params },
      ...layout2 && { layout: layout2 }
    };
  };
}
async function portable(store, recipe, transfer, effective = effectiveRecipe(store, recipe), findings = []) {
  if (recipe.archived || recipe.slug === RECIPE_COMMON_SLUG) reject("changed");
  const active = effective.active.filter((i) => i.from !== RECIPE_COMMON_SLUG);
  transfer.inherited = active.filter((i) => i.from !== recipe.slug).length;
  transfer.omitted = effective.active.length - active.length;
  const members = effective.chain.filter((link) => link.slug !== RECIPE_COMMON_SLUG).map((link) => {
    const source = store.recipes.find((e) => e.recipe.id === link.id)?.recipe;
    if (!source || source.archived) reject("dependency");
    known(source);
    return source;
  });
  const originals = new Map(members.flatMap((source) => source.items.map((item) => [source.slug + "#" + item.id, item])));
  const stages = effective.stages.filter((stage2) => active.some((item) => item.stage === stage2.id)).map((stage2, order) => {
    const local = members.some((r) => r.stages.includes(stage2)) ? stage2 : RECIPE_DEFAULT_STAGES.find((s) => s.id === stage2.id);
    if (!local) reject("dependency");
    known(local);
    return { id: local.id, title: local.title, order };
  });
  for (const { stage: stage2 } of active) {
    if (stages.some((s) => s.id === stage2)) continue;
    const shared = RECIPE_DEFAULT_STAGES.find((s) => s.id === stage2);
    if (!shared) reject("dependency");
    stages.push({ id: stage2, title: shared.title, order: stages.length });
  }
  const rules = active.map((item, index) => {
    const original = originals.get(item.from + "#" + item.id);
    if (original.overrides && !effective.chain.some((link) => original.overrides.startsWith(link.slug + "#")))
      throw new ShopRecipeError("dependency", index + 1, "settings");
    if (/^studio-[0-9a-f]{16}-s\d+-v\d+$/.test(original.id) && !original.params?.["tech.group"])
      throw new ShopRecipeError("dependency", index + 1, "settings");
    return original;
  });
  checkRuleDependencies(rules, findings);
  const projectRule = projection(rules, new Set(members.flatMap((r) => [r.slug, r.id])), transfer);
  const items = [];
  for (const [index, item] of rules.entries()) {
    try {
      items.push(await projectRule(item));
    } catch (error) {
      const code = failure(error);
      throw new ShopRecipeError(code, index + 1, code === "personal" ? "content" : "settings");
    }
  }
  numberPublishedInputs(items);
  return parsePortableRecipe({ schema: 1, stages, items });
}
function libraryLocations(store, effective) {
  const stages = new Map(effective.stages.map((s) => [s.id, s]));
  const titles = new Map(store.recipes.map((e) => [e.recipe.slug, e.recipe.title]));
  const positions =  new Map(), locations = [];
  for (const item of effective.active) {
    const position = (positions.get(item.stage) ?? 0) + 1;
    positions.set(item.stage, position);
    if (item.from === RECIPE_COMMON_SLUG) continue;
    const stage2 = stages.get(item.stage);
    const standard = !!stage2 && RECIPE_DEFAULT_STAGES.some((s) => s.id === stage2.id && s.title === stage2.title);
    const inheritedFrom = item.from !== effective.recipe.slug && titles.get(item.from);
    locations.push({ stage: stage2?.title ?? item.stage, standard, position, ...inheritedFrom && { inheritedFrom } });
  }
  return locations;
}
async function listShopRecipes(host) {
  const store = await readLibrary(host);
  const entries = new Map(store.recipes.map((entry) => [entry.recipe.id, entry]));
  const result = [];
  for (const row of recipesListResult(store, {}).recipes) {
    if (row.slug === RECIPE_COMMON_SLUG) continue;
    const entry = entries.get(row.id);
    let active = entry.recipe.items.filter((item) => RECIPE_ACTIVE_STATUSES.includes(item.status));
    const info = { id: row.id, revision: row.revision, title: row.title, folder: row.folderPath ?? "" };
    const transfer = { inherited: 0, omitted: 0, slots: {} };
    const findings = [];
    let effective;
    try {
      effective = effectiveRecipe(store, entry.recipe);
      active = effective.active.filter((item) => item.from !== RECIPE_COMMON_SLUG);
      const payload2 = await portable(store, entry.recipe, transfer, effective, findings);
      const limit2 = coverBytes(JSON.stringify(payload2));
      if (limit2 < 0) reject("size");
      result.push({ ...info, coverBytes: limit2, version: version(entry, store, payload2), ...portableStats(payload2), transfer });
    } catch (error) {
      const issue = error instanceof ShopRecipeError ? error.issue : void 0;
      const locations = issue && effective ? libraryLocations(store, effective) : [];
      const archivedParent = effective?.chain.some((link) => link.slug !== RECIPE_COMMON_SLUG && entries.get(link.id)?.recipe.archived);
      result.push({
        ...info,
        version: version(entry, store),
        transfer,
        blocked: failure(error),
        ...archivedParent && { archivedParent },
        ...issue && { issue, location: locations[issue.step - 1] },
        ...findings.length && { findings: findings.map((f) => ({ ...f, location: locations[f.step - 1] })) },
        items: active.length,
        checks: active.filter((i) => i.check).length,
        variants: active.filter((i) => i.params?.["tech.variant"]).length
      });
    }
  }
  return result;
}
async function prepareShopRecipe(choice3, host) {
  const store = await readLibrary(host);
  const entry = store.recipes.find((e) => e.recipe.id === choice3.id);
  if (!entry || entry.recipe.revision !== choice3.revision) reject("changed");
  try {
    const payload2 = await portable(store, entry.recipe, { inherited: 0, omitted: 0, slots: {} });
    if (coverBytes(JSON.stringify(payload2)) < 0) reject("size");
    if (version(entry, store, payload2) !== choice3.version) reject("changed");
    return payload2;
  } catch (error) {
    if (error instanceof ShopRecipeError) throw error;
    return reject(failure(error));
  }
}
async function importedItems(recipe, id2, now) {
  const items = [];
  const ids = new Map(recipe.items.map((s) => [s.id, s.id.startsWith("rule-") ? "shop-" + id2.slice(2, 14) + "-" + s.order : s.id]));
  const remap = substitutions(ids);
  for (const step2 of recipe.items) {
    const { layout: layout2, ...rule } = step2;
    let params = step2.params && Object.fromEntries(Object.entries(step2.params).map(([k, v]) => [k, typeof v === "string" ? remap(v) : v]));
    if (layout2) {
      const { studioLayoutParams: studioLayoutParams2 } = await Promise.resolve().then(() => (init_studio_layout(), studio_layout_exports));
      const packed = await studioLayoutParams2(
        layout2,
        RECIPE_LIMITS.params - Object.keys(params ?? {}).length
      );
      if (!packed) reject("dependency");
      params = { ...params, ...packed };
    }
    items.push({
      ...rule,
      ...params && { params },
      id: ids.get(rule.id),
      text: remap(rule.text),
      ...rule.section && { section: remap(rule.section) },
      ...rule.reason && { reason: remap(rule.reason) },
      ...rule.check && { check: { ...rule.check, text: remap(rule.check.text) } },
      rev: 1,
      status: "draft",
      needsReview: true,
      supersedes: [],
      createdAt: now,
      updatedAt: now,
      source: { kind: "user", author: { kind: "user" }, date: now.slice(0, 10) }
    });
  }
  return items;
}
function newTitle(title, store) {
  const taken = new Set([...store.recipes, ...store.duplicates ?? []].map((e) => e.recipe.title));
  let name = title;
  for (let n = 2; taken.has(name); n++) {
    const suffix = " (" + n + ")";
    name = Array.from(title).slice(0, RECIPE_LIMITS.title - suffix.length).join("") + suffix;
  }
  return name;
}
async function importShopRecipe(title, payload2, host, guard, options) {
  let refusal;
  const current = guard && (async () => {
    try {
      return await guard();
    } catch (error) {
      if (error instanceof ShopRequestError) refusal = error;
      throw error;
    }
  });
  try {
    if (current && !await current()) reject("unavailable");
    const recipe = parsePortableRecipe(payload2);
    const id2 = "r-" + crypto.randomUUID().replace(/-/g, "");
    const now = ( new Date()).toISOString();
    const items = await importedItems(recipe, id2, now);
    const legacyNames =  new Set([...RECIPE_LEGACY_TOPICS, ...options?.legacyNames ?? []]);
    const result = await writeRecipeImport(await storeHost(host, current), (store) => {
      const name = newTitle(title, store);
      const slug = recipeSlugFromTitle(store, name, legacyNames);
      const source = {
        schema: 1,
        id: id2,
        slug,
        title: name,
        description: "",
        extends: null,
        folderId: null,
        tags: [],
        legacySlugs: [],
        stages: recipe.stages,
        items,
        revision: 1,
        createdAt: now,
        updatedAt: now,
        archived: false
      };
      const request = parseRecipeImportParams({ keepStatuses: false, bundle: {
        format: RECIPE_BUNDLE_FORMAT,
        version: 1,
        exportedAt: now,
        folders: [],
        recipes: [{ recipe: source, extendsSlug: null }]
      } });
      const base = common2(store)?.recipe;
      const keys = new Set(base?.items.map((item) => item.id));
      if (items.some((item) => keys.has(item.id))) reject("dependency");
      const plan = planRecipeImport(store, request, {
        author: options?.author ?? { kind: "user" },
        operationId: options?.operationId,
        today: now.slice(0, 10),
        now,
        legacyNames
      }, () => id2);
      if (plan.folders || plan.created.length !== 1 || plan.notes.length) reject("dependency");
      const copy2 = plan.created[0].recipe;
      const effective = effectiveRecipe(store, copy2);
      const own2 = new Set(copy2.items.map((i) => i.id));
      if (planRecipeTechniques(effective, []).issues.some((issue) => own2.has(issue.itemId))) reject("dependency");
      if (!options) return plan;
      const shopOrigin = { cardId: options.cardId, version: options.version, copyId: copy2.id };
      const entry = plan.created[0];
      return { ...plan, created: [{
        ...entry,
        recipe: { ...copy2, shopOrigin },
        history: options.quote ? { ...entry.history, quote: options.quote } : entry.history
      }] };
    });
    const copy = result.created[0].recipe;
    return { id: copy.id, slug: copy.slug, title: copy.title, revision: copy.revision };
  } catch (error) {
    if (refusal) throw refusal;
    if (options?.author && error instanceof RecipeError && error.code === "RECIPE_LIMIT") throw error;
    return reject(failure(error));
  }
}

init_techniques();
function blocked(source, code, findings = [{ source, code }]) {
  return { ready: false, blocked: code, findings };
}
function locationOf(location) {
  if (!location) return;
  const stage2 = location.standard && RECIPE_DEFAULT_STAGES.find((s) => s.title === location.stage);
  return { stage: stage2 ? stage2.id : "custom", position: location.position, inherited: !!location.inheritedFrom };
}
function reportEntry(source, entry) {
  const code = entry.blocked;
  if (entry.archivedParent) return blocked(source, code, [{ source, code, kind: "archivedParent" }]);
  if (entry.findings?.length) return blocked(source, code, entry.findings.map((f) => ({
    source,
    code: f.code,
    kind: f.kind,
    step: f.step,
    location: locationOf(f.location),
    ...f.link && { link: f.link },
    ...f.tool && { tool: f.tool },
    ...f.extension && { extension: f.extension }
  })));
  if (entry.issue) return blocked(source, code, [{ source, code, ...entry.issue, location: locationOf(entry.location) }]);
  return blocked(source, code);
}
function emptyLibrary() {
  let files = { folders: null, recipes: [] };
  return {
    readStore: async () => files,
    async writeRecipe(id2, text3, expected) {
      if (expected !== "absent" || files.recipes.length) throw new ShopRecipeError("invalid");
      files = { folders: null, recipes: [{ id: id2, text: text3, revision: recipeSha256(text3) }] };
    }
  };
}
async function requirements(recipe) {
  const inputs =  new Map();
  const assets = [];
  const layouts = [];
  function collect(text3, field2, position) {
    mapShopSlots(text3, (kind, marker2) => {
      const input = inputs.get(marker2) ?? { marker: marker2, kind, steps: [] };
      const positions = input[field2] ??= [];
      if (positions[positions.length - 1] !== position) positions.push(position);
      inputs.set(marker2, input);
      return marker2;
    });
  }
  for (const stage2 of recipe.stages) collect(stage2.title, "stages", stage2.order + 1);
  for (const item of recipe.items) {
    const step2 = item.order + 1;
    collect(JSON.stringify(item), "steps", step2);
    if (typeof item.params?.slot === "string") {
      const { slot, required } = item.params;
      assets.push({ step: step2, slot, ...typeof required === "boolean" && { required } });
    }
    if (item.layout) {
      const { studioLayoutSlots: studioLayoutSlots2 } = await Promise.resolve().then(() => (init_studio_layout(), studio_layout_exports));
      const layout2 = item.layout;
      layouts.push({ step: step2, needsMask: layout2.needsMask, slots: studioLayoutSlots2(layout2) });
    }
  }
  return { inputs: [...inputs.values()], assets, layouts };
}
async function preflightShopRecipe(host, recipe) {
  const reader = {
    readStore: () => host.readStore(),
    async writeRecipe() {
      throw new ShopRecipeError("unavailable");
    }
  };
  let source = "selection";
  try {
    const entries = await listShopRecipes(reader);
    const id2 = entries.find((e) => e.id === recipe);
    const matches = id2 ? [id2] : entries.filter((e) => e.title === recipe);
    if (!matches.length) return blocked(source, "not_found");
    if (matches.length > 1) return blocked(source, "ambiguous");
    source = "prepare";
    const [entry] = matches;
    if (entry.blocked) return reportEntry(source, entry);
    const payload2 = await prepareShopRecipe(entry, reader);
    const json = JSON.stringify(payload2);
    source = "install";
    const target = emptyLibrary();
    const copy = await importShopRecipe(entry.title, payload2, target);
    source = "roundTrip";
    const installed = (await listShopRecipes(target)).find((e) => e.id === copy.id);
    if (!installed) return blocked(source, "invalid");
    if (installed.blocked) return reportEntry(source, installed);
    const restored = await prepareShopRecipe(installed, target);
    if (JSON.stringify(restored) !== json) {
      const index = payload2.items.findIndex((item, i) => JSON.stringify(item) !== JSON.stringify(restored.items[i]));
      const code = "roundtrip_mismatch";
      return blocked(source, code, [{ source, code, ...index >= 0 && { step: index + 1 } }]);
    }
    return {
      ready: true,
      id: entry.id,
      stamp: entry.version,
      revision: entry.revision,
      stages: payload2.stages.length,
      items: entry.items,
      checks: entry.checks,
      variants: entry.variants,
      transfer: entry.transfer,
      bytes: new TextEncoder().encode(json).length,
      coverBytes: entry.coverBytes,
      requirements: await requirements(payload2),
      package: payload2
    };
  } catch (error) {
    if (!(error instanceof ShopRecipeError)) return blocked(source, "invalid");
    return blocked(source, error.code, [{ source, code: error.code, ...error.issue }]);
  }
}
export {
  parseTechnique,
  preflightShopRecipe,
  techniqueCue
};
