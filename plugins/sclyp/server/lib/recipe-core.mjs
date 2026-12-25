export const RECIPE_ITEM_TYPES = ["step", "check", "propose", "gate", "default", "ban", "asset"];
export const RECIPE_STATUSES = ["confirmed", "draft", "superseded", "retired"];
/** What a default read returns: confirmed items and drafts (flagged by their status). */
export const RECIPE_ACTIVE_STATUSES = ["confirmed", "draft"];
export const RECIPE_EVIDENCE_KINDS = ["frame", "file", "revision", "tool", "quote", "note"];
export const RECIPE_LINK_KINDS = ["mcp-tool", "motion-template", "caption-preset", "sound", "scene-layout", "voice-preset", "recipe", "memory", "external"];
/** `quote`: an agent may confirm an item with the user's verbatim quote; `ui-only`: only the user confirms (in Sclyp). */
export const RECIPE_CONFIRM_POLICIES = ["quote", "ui-only"];
export const RECIPE_COMMON_SLUG = "common";
export const RECIPE_LEGACY_TOPICS = [];
export const RECIPE_DEFAULT_STAGES = [
    { id: "prepare", title: "Подготовка", order: 0 }, { id: "proposal", title: "Анализ и предложение", order: 1 },
    { id: "edit", title: "Монтаж", order: 2 }, { id: "voice", title: "Звук и голос", order: 3 },
    { id: "graphics", title: "Графика и вставки", order: 4 }, { id: "captions", title: "Субтитры", order: 5 },
    { id: "review", title: "Проверка", order: 6 }, { id: "export", title: "Экспорт и публикация", order: 7 },
];
export const RECIPE_LIMITS = Object.freeze({
    recipeBytes: 1_048_576, items: 1000, recipes: 500, folders: 200, folderDepth: 4, extendsDepth: 3, ops: 50,
    title: 120, description: 2000, text: 2000, reason: 1000, section: 60, quote: 1000, checkText: 500, params: 24,
    paramValue: 200, links: 16, linkRef: 200, linkNote: 300, tags: 12, stages: 24, stageTitle: 60, folderName: 60,
    legacySlugs: 16, video: 40, label: 80, client: 80, session: 120, readLimit: 200, searchLimit: 50, historyLimit: 50,
    legacyFile: 120,
});
export const RECIPE_ID_PATTERN = /^r-[a-z0-9]{1,40}$/;
export const RECIPE_FOLDER_ID_PATTERN = /^f-[a-z0-9]{1,40}$/;
export const RECIPE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const RECIPE_LEGACY_SLUG_PATTERN = /^[a-z0-9][a-z0-9.-]{0,79}$/;
export const RECIPE_ITEM_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;
export const RECIPE_STAGE_ID_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
export const RECIPE_TOOL_NAME_PATTERN = /^[a-z][a-z0-9_]{1,63}$/;
const TAG_PATTERN = /^[\p{Ll}\p{N}][\p{Ll}\p{N}-]{0,31}$/u;
const PARAM_KEY_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/;
const DATE_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const HASH_PATTERN = /^[0-9a-f]{64}$/;
/** Suppress only complete and intact packed Studio layouts in human-readable
 * views. Keep every parameter in JSON and in the effective item hash. */
export function studioLayoutDigest(params, requireTechnique = true) {
    if (!params || (requireTechnique && (!params["tech.group"] || !params["tech.variant"])))
        return null;
    const count = Object.keys(params).filter(k => k.startsWith("studio.layout.")).length;
    if (!count || count > RECIPE_LIMITS.params)
        return null;
    let data = "";
    for (let i = 1; i <= count; i++) {
        const part = params["studio.layout." + i];
        if (typeof part !== "string" || !part || part.length > RECIPE_LIMITS.paramValue)
            return null;
        data += part;
    }
    const parts = /^v1\.([0-9a-f]{64})\.([A-Za-z0-9_-]+)$/.exec(data);
    return parts && recipeSha256(parts[2]) === parts[1] ? parts[1] : null;
}
function readableParamKeys(params) {
    const packed = studioLayoutDigest(params);
    return Object.keys(params).filter(k => !packed || !k.startsWith("studio.layout."));
}
export const RECIPE_FORMATS = ["auto", "talking-head", "longform", "tutorial", "process", "atmosphere", "highlights"];
export const RECIPE_PREPARATIONS = ["auto", "clean", "full"];
export const DEFAULT_RECIPE_BRIEF = { format: "auto", preparation: "auto" };
/** A refused request or an unusable file, with a stable code. */
export class RecipeError extends Error {
    cause;
    code;
    constructor(code, message, cause) {
        super(message);
        this.cause = cause;
        this.code = code;
        this.name = "RecipeError";
    }
}
const fail = (code, message) => { throw new RecipeError(code, message); };
const bad = (message) => fail("INVALID_REQUEST", message);
const broken = (message) => fail("RECIPE_INVALID", message);
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const chars = (text) => Array.from(text).length;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u;
// eslint-disable-next-line no-control-regex
const CONTROL_LINE = /[\u0000-\u001f\u007f-\u009f]/u;
function exactKeys(value, path, required, optional = [], fault = bad) {
    if (!isRecord(value))
        return fault(`${path} must be an object`);
    for (const key of required)
        if (!own(value, key))
            fault(`${path}.${key} is required`);
    if (fault !== broken)
        for (const key of Object.keys(value))
            if (!required.includes(key) && !optional.includes(key))
                fault(`${path} has an unknown key: ${key.slice(0, 64)}`);
    return value;
}
/** The parsed object of a stored file with its unknown keys kept (requests have none: `exactKeys` refused them). */
const withUnknown = (parsed, raw, required, optional = []) => keepUnknown(parsed, raw, [...required, ...optional]);
/** A string of `min…max` characters without control characters (`multiline`: line breaks and tabs allowed). */
function text(value, path, max, options = {}) {
    const fault = options.fault ?? bad;
    const min = options.min ?? 1;
    if (typeof value !== "string")
        return fault(`${path} must be a string`);
    const length = chars(value);
    if (length < min || length > max)
        return fault(`${path} must have ${min}…${max} characters`);
    if ((options.multiline ? CONTROL : CONTROL_LINE).test(value))
        return fault(`${path} must not hold control characters`);
    if (min > 0 && !value.trim())
        return fault(`${path} must not be blank`);
    return value;
}
const integer = (value, path, min, max, fault = bad) => Number.isSafeInteger(value) && value >= min && value <= max ? value : fault(`${path} must be an integer in ${min}…${max}`);
const finite = (value, path, fault = bad) => typeof value === "number" && Number.isFinite(value) ? value : fault(`${path} must be a finite number`);
const matching = (value, path, pattern, fault = bad) => typeof value === "string" && pattern.test(value) ? value : fault(`${path} must match ${pattern.source}`);
const oneOf = (value, path, values, fault = bad) => values.includes(value) ? value : fault(`${path} must be one of ${values.join(", ")}`);
const flag = (value, path, fault = bad) => typeof value === "boolean" ? value : fault(`${path} must be a boolean`);
function list(value, path, max, each, fault = bad) {
    if (!Array.isArray(value) || value.length > max)
        return fault(`${path} must be an array of at most ${max} entries`);
    return value.map((item, index) => each(item, `${path}[${index}]`));
}
const unique = (values, path, fault = bad) => {
    const seen = new Set();
    for (const value of values) {
        if (seen.has(value))
            fault(`${path} has a duplicate: ${value}`);
        seen.add(value);
    }
};
const isoTime = (value, path, fault = bad) => typeof value === "string" && value.length <= 40 && !Number.isNaN(Date.parse(value)) ? value : fault(`${path} must be an ISO date-time`);
/** Same text whatever the key order (hashes and comparisons). */
export function recipeCanonicalJson(value) {
    if (Array.isArray(value))
        return `[${value.map(recipeCanonicalJson).join(",")}]`;
    if (isRecord(value))
        return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${recipeCanonicalJson(value[key])}`).join(",")}}`;
    return JSON.stringify(value);
}
function setOwn(object, key, value) { Object.defineProperty(object, key, { value, enumerable: true, writable: true, configurable: true }); }
const same = (a, b) => recipeCanonicalJson(a) === recipeCanonicalJson(b);
function compact(value) {
    const result = {};
    for (const key of Object.keys(value))
        if (value[key] !== undefined)
            setOwn(result, key, value[key]);
    const kept = keptOf(value);
    if (kept)
        result[KEPT] = kept;
    return result;
}
const KEPT = Symbol("sclyp.recipe.kept");
function keptOf(value) { return typeof value === "object" && value !== null ? value[KEPT] : undefined; }
/** Attaches the keys of `raw` outside `known` (and links of unknown kinds) to `parsed`. */
function keepUnknown(parsed, raw, known, links = []) {
    const keys = [];
    let anchor = null;
    for (const key of Object.keys(raw)) {
        if (known.includes(key))
            anchor = key;
        else
            keys.push([anchor, key, raw[key]]);
    }
    if (!keys.length && !links.length)
        return parsed;
    const kept = { ...(keys.length ? { keys } : {}), ...(links.length ? { links } : {}) };
    parsed[KEPT] = kept;
    return parsed;
}
/** `next` carries what a newer Sclyp wrote on `previous` (an edit rebuilt the object). */
function carryUnknown(next, previous) {
    const kept = keptOf(previous);
    if (kept && !keptOf(next))
        next[KEPT] = kept;
    return next;
}
/** `ordered` (the object's known keys in file order) with the kept keys back after the key they followed, and kept links
 * back at their index; a key whose anchor is gone goes last. */
function restoreUnknown(ordered, kept) {
    if (!kept)
        return ordered;
    if (kept.links?.length && Array.isArray(ordered.links)) {
        const links = [...ordered.links];
        for (const [index, link] of kept.links)
            links.splice(Math.min(index, links.length), 0, link);
        ordered = { ...ordered, links };
    }
    if (!kept.keys?.length)
        return ordered;
    const result = {};
    const after = (anchor) => { for (const [at, key, value] of kept.keys)
        if (at === anchor && !own(ordered, key))
            setOwn(result, key, value); };
    after(null);
    for (const key of Object.keys(ordered)) {
        setOwn(result, key, ordered[key]);
        after(key);
    }
    for (const [at, key, value] of kept.keys)
        if (at !== null && !own(ordered, at) && !own(result, key))
            setOwn(result, key, value);
    return result;
}
/** A value as a file holds it: what a newer Sclyp wrote put back, at every depth. */
function fileValue(value) {
    if (Array.isArray(value))
        return value.map(fileValue);
    if (!isRecord(value))
        return value;
    const out = {};
    for (const key of Object.keys(value))
        if (value[key] !== undefined)
            setOwn(out, key, fileValue(value[key]));
    return restoreUnknown(out, keptOf(value));
}
export const recipeUnknownKeys = (value) => [...(keptOf(value)?.keys ?? []).map(([, key]) => key), ...(keptOf(value)?.links?.length ? ["links"] : [])];
/** SHA-256 of the UTF-8 bytes of `input`, lowercase hex (pure: the same in the editor and the MCP server). */
export function recipeSha256(input) {
    const bytes = [];
    for (const symbol of input) {
        let code = symbol.codePointAt(0);
        if (code >= 0xd800 && code <= 0xdfff)
            code = 0xfffd;
        if (code < 0x80)
            bytes.push(code);
        else if (code < 0x800)
            bytes.push(0xc0 | code >> 6, 0x80 | code & 63);
        else if (code < 0x10000)
            bytes.push(0xe0 | code >> 12, 0x80 | code >> 6 & 63, 0x80 | code & 63);
        else
            bytes.push(0xf0 | code >> 18, 0x80 | code >> 12 & 63, 0x80 | code >> 6 & 63, 0x80 | code & 63);
    }
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be,
        0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc,
        0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
        0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585,
        0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814,
        0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56)
        bytes.push(0);
    for (let shift = 56; shift >= 0; shift -= 8)
        bytes.push(shift >= 32 ? Math.floor(bitLength / 2 ** shift) & 255 : bitLength >>> shift & 255);
    const w = new Array(64);
    const rotr = (x, n) => x >>> n | x << 32 - n;
    for (let offset = 0; offset < bytes.length; offset += 64) {
        for (let i = 0; i < 16; i++)
            w[i] = (bytes[offset + i * 4] << 24 | bytes[offset + i * 4 + 1] << 16 | bytes[offset + i * 4 + 2] << 8 | bytes[offset + i * 4 + 3]) >>> 0;
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
            const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, k] = h;
        for (let i = 0; i < 64; i++) {
            const t1 = (k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i]) >>> 0;
            const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + (a & b ^ a & c ^ b & c)) >>> 0;
            k = g;
            g = f;
            f = e;
            e = (d + t1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (t1 + t2) >>> 0;
        }
        h[0] = (h[0] + a) >>> 0;
        h[1] = (h[1] + b) >>> 0;
        h[2] = (h[2] + c) >>> 0;
        h[3] = (h[3] + d) >>> 0;
        h[4] = (h[4] + e) >>> 0;
        h[5] = (h[5] + f) >>> 0;
        h[6] = (h[6] + g) >>> 0;
        h[7] = (h[7] + k) >>> 0;
    }
    return h.map(value => value.toString(16).padStart(8, "0")).join("");
}
// ─── file shapes ──────────────────────────────────────────────────────────────────────────────────────────────────
function parseAuthor(value, path, fault = bad) {
    if (!isRecord(value))
        return fault(`${path} must be an object`);
    if (value.kind === "user" || value.kind === "system") {
        exactKeys(value, path, ["kind"], [], fault);
        return withUnknown({ kind: value.kind }, value, ["kind"]);
    }
    const agent = exactKeys(value, path, ["kind", "client", "session"], ["label"], fault);
    if (agent.kind !== "agent")
        return fault(`${path}.kind must be user, agent or system`);
    return withUnknown(compact({ kind: "agent", client: text(agent.client, `${path}.client`, RECIPE_LIMITS.client, { fault }),
        session: text(agent.session, `${path}.session`, RECIPE_LIMITS.session, { fault }),
        label: agent.label === undefined ? undefined : text(agent.label, `${path}.label`, RECIPE_LIMITS.label, { fault }) }), agent, ["kind", "client", "session", "label"]);
}
function parseLegacy(value, path, fault = bad) {
    const legacy = exactKeys(value, path, ["file", "sha256", "lines"], [], fault);
    const lines = Array.isArray(legacy.lines) && legacy.lines.length === 2 ? legacy.lines : fault(`${path}.lines must be [first, last]`);
    const first = integer(lines[0], `${path}.lines[0]`, 1, 1_000_000, fault);
    const last = integer(lines[1], `${path}.lines[1]`, first, 1_000_000, fault);
    return withUnknown({ file: text(legacy.file, `${path}.file`, RECIPE_LIMITS.legacyFile, { fault }), sha256: matching(legacy.sha256, `${path}.sha256`, HASH_PATTERN, fault), lines: [first, last] }, legacy, ["file", "sha256", "lines"]);
}
function parseSource(value, path, fault = bad) {
    const source = exactKeys(value, path, ["kind", "date", "author"], ["quote", "video", "legacy"], fault);
    return withUnknown(compact({ kind: oneOf(source.kind, `${path}.kind`, ["user", "agent"], fault),
        quote: source.quote === undefined ? undefined : text(source.quote, `${path}.quote`, RECIPE_LIMITS.quote, { multiline: true, fault }),
        date: matching(source.date, `${path}.date`, DATE_PATTERN, fault),
        video: source.video === undefined ? undefined : text(source.video, `${path}.video`, RECIPE_LIMITS.video, { fault }),
        author: parseAuthor(source.author, `${path}.author`, fault),
        legacy: source.legacy === undefined ? undefined : parseLegacy(source.legacy, `${path}.legacy`, fault) }), source, ["kind", "date", "author", "quote", "video", "legacy"]);
}
function parseConfirmation(value, path, fault = bad) {
    const confirmation = exactKeys(value, path, ["date", "author"], ["quote", "video"], fault);
    return withUnknown(compact({ quote: confirmation.quote === undefined ? undefined : text(confirmation.quote, `${path}.quote`, RECIPE_LIMITS.quote, { multiline: true, fault }),
        date: matching(confirmation.date, `${path}.date`, DATE_PATTERN, fault),
        video: confirmation.video === undefined ? undefined : text(confirmation.video, `${path}.video`, RECIPE_LIMITS.video, { fault }),
        author: parseAuthor(confirmation.author, `${path}.author`, fault) }), confirmation, ["date", "author", "quote", "video"]);
}
function parseParams(value, path, fault = bad) {
    if (!isRecord(value))
        return fault(`${path} must be an object`);
    const keys = Object.keys(value);
    if (keys.length > RECIPE_LIMITS.params)
        fault(`${path} holds at most ${RECIPE_LIMITS.params} keys`);
    const params = {};
    for (const key of keys) {
        matching(key, `${path} key`, PARAM_KEY_PATTERN, fault);
        const item = value[key];
        if (key === "__proto__")
            fault(`${path} key __proto__ is not allowed; name the param differently`);
        params[key] = typeof item === "boolean" ? item : typeof item === "number" ? finite(item, `${path}.${key}`, fault)
            : text(item, `${path}.${key}`, RECIPE_LIMITS.paramValue, { min: 0, fault });
    }
    return params;
}
function parseCheck(value, path, fault = bad) {
    const check = exactKeys(value, path, ["text"], ["evidence"], fault);
    const evidence = check.evidence === undefined ? [] : list(check.evidence, `${path}.evidence`, RECIPE_EVIDENCE_KINDS.length, (kind, at) => oneOf(kind, at, RECIPE_EVIDENCE_KINDS, fault), fault);
    unique(evidence, `${path}.evidence`, fault);
    return withUnknown({ text: text(check.text, `${path}.text`, RECIPE_LIMITS.checkText, { multiline: true, fault }), evidence }, check, ["text", "evidence"]);
}
function parseLink(value, path, fault = bad) {
    const link = exactKeys(value, path, ["kind", "ref"], ["note"], fault);
    const kind = oneOf(link.kind, `${path}.kind`, RECIPE_LINK_KINDS, fault);
    const ref = kind === "mcp-tool" ? matching(link.ref, `${path}.ref`, RECIPE_TOOL_NAME_PATTERN, fault) : text(link.ref, `${path}.ref`, RECIPE_LIMITS.linkRef, { fault });
    if (link.note !== undefined && kind !== "external")
        fault(`${path}.note is for external links`);
    return withUnknown(compact({ kind, ref, note: link.note === undefined ? undefined : text(link.note, `${path}.note`, RECIPE_LIMITS.linkNote, { fault }) }), link, ["kind", "ref", "note"]);
}
function parseStoredLinks(value, path, fault) {
    const links = [];
    const unknown = [];
    list(value, path, RECIPE_LIMITS.links, (link, at) => {
        if (isRecord(link) && typeof link.kind === "string" && !RECIPE_LINK_KINDS.includes(link.kind))
            unknown.push([links.length + unknown.length, link]);
        else
            links.push(parseLink(link, at, fault));
    }, fault);
    return { links, unknown };
}
/** `slug#itemId` of an item in another recipe of the chain. */
const ITEM_REF_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}#[a-z0-9][a-z0-9._-]{0,63}$/;
const ITEM_KEYS = ["id", "rev", "type", "stage", "order", "text", "links", "source", "status", "supersedes", "createdAt", "updatedAt"];
const ITEM_OPTIONAL = ["section", "reason", "params", "check", "confirmedVia", "confirmation", "supersededBy", "overrides", "retiredReason", "needsReview"];
/** A stored item (file shape, canonical key order). */
function parseItem(value, path, fault = broken) {
    const item = exactKeys(value, path, ITEM_KEYS, ITEM_OPTIONAL, fault);
    const status = oneOf(item.status, `${path}.status`, RECIPE_STATUSES, fault);
    const links = parseStoredLinks(item.links, `${path}.links`, fault);
    const supersedes = list(item.supersedes, `${path}.supersedes`, 50, (id, at) => typeof id === "string" && (RECIPE_ITEM_ID_PATTERN.test(id) || ITEM_REF_PATTERN.test(id)) ? id : fault(`${at} must be an item id`), fault);
    return keepUnknown(compact({
        id: matching(item.id, `${path}.id`, RECIPE_ITEM_ID_PATTERN, fault), rev: integer(item.rev, `${path}.rev`, 1, Number.MAX_SAFE_INTEGER, fault),
        type: oneOf(item.type, `${path}.type`, RECIPE_ITEM_TYPES, fault), stage: matching(item.stage, `${path}.stage`, RECIPE_STAGE_ID_PATTERN, fault),
        section: item.section === undefined ? undefined : text(item.section, `${path}.section`, RECIPE_LIMITS.section, { fault }),
        order: finite(item.order, `${path}.order`, fault), text: text(item.text, `${path}.text`, RECIPE_LIMITS.text, { multiline: true, fault }),
        reason: item.reason === undefined ? undefined : text(item.reason, `${path}.reason`, RECIPE_LIMITS.reason, { multiline: true, fault }),
        params: item.params === undefined ? undefined : parseParams(item.params, `${path}.params`, fault),
        check: item.check === undefined ? undefined : parseCheck(item.check, `${path}.check`, fault),
        links: links.links, source: parseSource(item.source, `${path}.source`, fault), status,
        confirmedVia: item.confirmedVia === undefined ? undefined : oneOf(item.confirmedVia, `${path}.confirmedVia`, ["user", "agent-quote"], fault),
        confirmation: item.confirmation === undefined ? undefined : parseConfirmation(item.confirmation, `${path}.confirmation`, fault),
        supersedes, supersededBy: item.supersededBy === undefined ? undefined : matching(item.supersededBy, `${path}.supersededBy`, RECIPE_ITEM_ID_PATTERN, fault),
        overrides: item.overrides === undefined ? undefined : matching(item.overrides, `${path}.overrides`, ITEM_REF_PATTERN, fault),
        retiredReason: item.retiredReason === undefined ? undefined : text(item.retiredReason, `${path}.retiredReason`, RECIPE_LIMITS.reason, { multiline: true, fault }),
        needsReview: item.needsReview === undefined ? undefined : flag(item.needsReview, `${path}.needsReview`, fault),
        createdAt: isoTime(item.createdAt, `${path}.createdAt`, fault), updatedAt: isoTime(item.updatedAt, `${path}.updatedAt`, fault),
    }), item, [...ITEM_KEYS, ...ITEM_OPTIONAL], links.unknown);
}
function parseStages(value, path, fault = bad) {
    const stages = list(value, path, RECIPE_LIMITS.stages, (stage, at) => {
        const entry = exactKeys(stage, at, ["id", "title"], ["order"], fault);
        return withUnknown({ id: matching(entry.id, `${at}.id`, RECIPE_STAGE_ID_PATTERN, fault), title: text(entry.title, `${at}.title`, RECIPE_LIMITS.stageTitle, { fault }),
            order: entry.order === undefined ? 0 : finite(entry.order, `${at}.order`, fault) }, entry, ["id", "title", "order"]);
    }, fault);
    unique(stages.map(stage => stage.id), path, fault);
    return stages;
}
const parseTags = (value, path, fault = bad) => {
    const tags = list(value, path, RECIPE_LIMITS.tags, (tag, at) => matching(tag, at, TAG_PATTERN, fault), fault);
    unique(tags, path, fault);
    return tags;
};
const parseLegacySlugs = (value, path, fault = bad) => {
    const slugs = list(value, path, RECIPE_LIMITS.legacySlugs, (slug, at) => matching(slug, at, RECIPE_LEGACY_SLUG_PATTERN, fault), fault);
    unique(slugs, path, fault);
    return slugs;
};
const RECIPE_KEYS = ["schema", "id", "slug", "title", "description", "folderId", "extends", "tags", "legacySlugs", "stages", "items", "revision", "createdAt", "updatedAt", "archived"];
/** A recipe file's JSON (a UTF-8 BOM is fine); `id` must be the file's. Fails RECIPE_INVALID. */
export function parseRecipeText(source, id) {
    let value;
    try {
        value = JSON.parse(source.charCodeAt(0) === 0xfeff ? source.slice(1) : source);
    }
    catch {
        return broken(`recipe ${id ?? ""} is not JSON`.replace("  ", " "));
    }
    return parseRecipeValue(value, id);
}
function parseRecipeValue(value, id) {
    const fault = broken;
    const recipe = exactKeys(value, "recipe", RECIPE_KEYS, ["autoLegacySlugs", "agentLegacySlugs"], fault);
    if (recipe.schema !== 1)
        fault("recipe.schema must be 1");
    const recipeId = matching(recipe.id, "recipe.id", RECIPE_ID_PATTERN, fault);
    if (id !== undefined && recipeId !== id)
        fault(`recipe.id ${recipeId} does not match its file ${id}`);
    const items = list(recipe.items, "recipe.items", RECIPE_LIMITS.items, (item, at) => parseItem(item, at, fault), fault);
    unique(items.map(item => item.id), "recipe.items", fault);
    const legacySlugs = parseLegacySlugs(recipe.legacySlugs, "recipe.legacySlugs", fault);
    // A mark of a name that is no longer an alias (a hand edit) is dropped, never a reason to refuse the file.
    const autoLegacySlugs = recipe.autoLegacySlugs === undefined ? [] : parseLegacySlugs(recipe.autoLegacySlugs, "recipe.autoLegacySlugs", fault).filter(slug => legacySlugs.includes(slug));
    const agentLegacySlugs = recipe.agentLegacySlugs === undefined ? [] : parseLegacySlugs(recipe.agentLegacySlugs, "recipe.agentLegacySlugs", fault).filter(slug => legacySlugs.includes(slug) && !autoLegacySlugs.includes(slug));
    return withUnknown({
        schema: 1, id: recipeId, slug: matching(recipe.slug, "recipe.slug", RECIPE_SLUG_PATTERN, fault),
        title: text(recipe.title, "recipe.title", RECIPE_LIMITS.title, { fault }),
        description: text(recipe.description, "recipe.description", RECIPE_LIMITS.description, { min: 0, multiline: true, fault }),
        folderId: recipe.folderId === null ? null : matching(recipe.folderId, "recipe.folderId", RECIPE_FOLDER_ID_PATTERN, fault),
        extends: recipe.extends === null ? null : matching(recipe.extends, "recipe.extends", RECIPE_ID_PATTERN, fault),
        tags: parseTags(recipe.tags, "recipe.tags", fault), legacySlugs, ...(autoLegacySlugs.length ? { autoLegacySlugs } : {}), ...(agentLegacySlugs.length ? { agentLegacySlugs } : {}),
        stages: parseStages(recipe.stages, "recipe.stages", fault), items,
        revision: integer(recipe.revision, "recipe.revision", 1, Number.MAX_SAFE_INTEGER, fault),
        createdAt: isoTime(recipe.createdAt, "recipe.createdAt", fault), updatedAt: isoTime(recipe.updatedAt, "recipe.updatedAt", fault),
        archived: flag(recipe.archived, "recipe.archived", fault),
    }, recipe, RECIPE_KEYS, ["autoLegacySlugs", "agentLegacySlugs"]);
}
/** The recipe file text: pretty JSON (2 spaces), stable key order, a final line break. */
export const serializeRecipe = (recipe) => `${JSON.stringify(orderedRecipe(recipe), null, 2)}\n`;
export function assertRecipeWritable(recipe, tooLarge = "The recipe would exceed 1 MiB") {
    const text = serializeRecipe(recipe);
    if (utf8Length(text) > RECIPE_LIMITS.recipeBytes)
        fail("RECIPE_LIMIT", tooLarge);
    try {
        parseRecipeText(text, recipe.id);
    }
    catch (cause) {
        fail("RECIPE_WRITE_INVALID", `${recipe.slug} would be written as a file this Sclyp cannot read back (${cause instanceof Error ? cause.message : String(cause)}); nothing was written`);
    }
    return text;
}
function orderedRecipe(recipe) {
    const ordered = {};
    for (const key of RECIPE_KEYS) {
        ordered[key] = key === "items" ? recipe.items.map(orderedItem) : fileValue(recipe[key]);
        if (key === "legacySlugs" && recipe.autoLegacySlugs?.length)
            ordered.autoLegacySlugs = recipe.autoLegacySlugs;
        if (key === "legacySlugs" && recipe.agentLegacySlugs?.length)
            ordered.agentLegacySlugs = recipe.agentLegacySlugs;
    }
    return restoreUnknown(ordered, keptOf(recipe));
}
function orderedItem(item) {
    const ordered = {};
    for (const key of ["id", "rev", "type", "stage", "section", "order", "text", "reason", "params", "check", "links", "source", "status", "confirmedVia", "confirmation",
        "supersedes", "supersededBy", "overrides", "retiredReason", "needsReview", "createdAt", "updatedAt"])
        if (item[key] !== undefined)
            ordered[key] = fileValue(item[key]);
    return restoreUnknown(ordered, keptOf(item));
}
export function parseRecipeFoldersText(source) {
    let value;
    try {
        value = JSON.parse(source.charCodeAt(0) === 0xfeff ? source.slice(1) : source);
    }
    catch {
        return broken("folders.json is not JSON");
    }
    const fault = broken;
    const file = exactKeys(value, "folders", ["version", "revision", "folders"], ["confirmPolicy"], fault);
    if (file.version !== 1)
        fault("folders.version must be 1");
    const folders = list(file.folders, "folders.folders", RECIPE_LIMITS.folders, (folder, at) => {
        const entry = exactKeys(folder, at, ["id", "name", "parentId", "order"], [], fault);
        return withUnknown({ id: matching(entry.id, `${at}.id`, RECIPE_FOLDER_ID_PATTERN, fault), name: text(entry.name, `${at}.name`, RECIPE_LIMITS.folderName, { fault }),
            parentId: entry.parentId === null ? null : matching(entry.parentId, `${at}.parentId`, RECIPE_FOLDER_ID_PATTERN, fault), order: finite(entry.order, `${at}.order`, fault) }, entry, ["id", "name", "parentId", "order"]);
    }, fault);
    unique(folders.map(folder => folder.id), "folders.folders", fault);
    return withUnknown(compact({ version: 1, revision: integer(file.revision, "folders.revision", 0, Number.MAX_SAFE_INTEGER, fault),
        confirmPolicy: file.confirmPolicy === undefined ? undefined : oneOf(file.confirmPolicy, "folders.confirmPolicy", RECIPE_CONFIRM_POLICIES, fault), folders }), file, ["version", "revision", "folders", "confirmPolicy"]);
}
export const serializeRecipeFolders = (folders) => `${JSON.stringify(restoreUnknown(compact({ version: 1, revision: folders.revision, confirmPolicy: folders.confirmPolicy,
    folders: folders.folders.map(folder => restoreUnknown({ id: folder.id, name: folder.name, parentId: folder.parentId, order: folder.order }, keptOf(folder))) }), keptOf(folders)), null, 2)}\n`;
const EMPTY_FOLDERS = { version: 1, revision: 0, folders: [] };
/** The store as native (or the MCP server's file reader) read it. A recipe file that cannot be used is listed in
 * `unreadable` with why, never hides the others; a broken folders file fails (RECIPE_INVALID). */
export function loadRecipeStore(files) {
    const unreadable = [...(files.unreadable ?? [])];
    const recipes = [];
    for (const file of files.recipes) {
        try {
            recipes.push({ recipe: parseRecipeText(file.text, file.id), fileRevision: file.revision });
        }
        catch (error) {
            if (!(error instanceof RecipeError))
                throw error;
            unreadable.push({ id: file.id, error: error.message });
        }
    }
    // Two recipes with one slug (two windows created it at once): the one created first keeps it, whatever the file order; the
    // other is a `duplicate` — listed as unreadable with how to fix it, and addressable by its id for a renaming meta op.
    const slugs = new Map();
    for (const entry of [...recipes].sort((a, b) => a.recipe.createdAt.localeCompare(b.recipe.createdAt) || (a.recipe.id < b.recipe.id ? -1 : 1))) {
        if (!slugs.has(entry.recipe.slug))
            slugs.set(entry.recipe.slug, entry);
    }
    const usable = recipes.filter(entry => slugs.get(entry.recipe.slug) === entry);
    const duplicates = recipes.filter(entry => slugs.get(entry.recipe.slug) !== entry);
    for (const entry of duplicates)
        unreadable.push({ id: entry.recipe.id, error: `slug ${entry.recipe.slug} is also used by ${slugs.get(entry.recipe.slug).recipe.id}, created first; `
                + `rename this one: recipe_edit {recipe:"${entry.recipe.id}", expectedRevision:${entry.recipe.revision}, ops:[{op:"meta", slug:"<a free slug>"}]}` });
    return { folders: files.folders ? parseRecipeFoldersText(files.folders.text) : EMPTY_FOLDERS, foldersRevision: files.folders?.revision ?? "absent",
        recipes: usable, unreadable, duplicates };
}
export const recipeConfirmPolicy = (store) => store.folders.confirmPolicy ?? "quote";
// ─── lookup and effective resolution ─────────────────────────────────────────────────────────────────────────────
/** A recipe by slug (preferred) or id. NOT_FOUND names the slugs there are. */
export function recipeEntry(store, handle) {
    const found = store.recipes.find(entry => entry.recipe.slug === handle) ?? store.recipes.find(entry => entry.recipe.id === handle)
        ?? store.duplicates?.find(entry => entry.recipe.id === handle);
    return found ?? fail("NOT_FOUND", `No recipe "${handle.slice(0, 80)}". Recipes: ${store.recipes.map(entry => entry.recipe.slug).sort().join(", ") || "none"} (recipes_list)`);
}
const recipeIndexes = new WeakMap();
function recipeIndex(store) {
    let index = recipeIndexes.get(store);
    if (!index) {
        index = new Map(store.recipes.map(entry => [entry.recipe.id, entry.recipe]));
        recipeIndexes.set(store, index);
    }
    return index;
}
const byId = (store, id) => recipeIndex(store).get(id);
const commonRecipe = (store) => store.recipes.find(entry => entry.recipe.slug === RECIPE_COMMON_SLUG)?.recipe;
function extendsChain(store, leaf, parentOf = recipe => recipe.extends, admitDuplicates = false) {
    const chain = [leaf];
    for (let parentId = parentOf(leaf); parentId !== null;) {
        if (chain.some(recipe => recipe.id === parentId))
            return fail("RECIPE_EXTENDS_CYCLE", `Recipe ${leaf.slug} extends itself through ${chain.map(recipe => recipe.slug).join(" → ")}`);
        const duplicate = store.duplicates?.find(entry => entry.recipe.id === parentId)?.recipe;
        const parent = byId(store, parentId) ?? (admitDuplicates ? duplicate : undefined) ?? (duplicate
            ? fail("RECIPE_PARENT_MISSING", `Recipe ${chain[chain.length - 1].slug} extends ${parentId}, which lost its slug ${duplicate.slug} to a recipe created first (two sessions created it at once); rename the duplicate: recipe_edit {recipe:"${parentId}", expectedRevision:${duplicate.revision}, ops:[{op:"meta", slug:"<a free slug>"}]}`)
            : fail("RECIPE_PARENT_MISSING", `Recipe ${chain[chain.length - 1].slug} extends ${parentId}, which is not in the store; point extends at an existing recipe (recipe_edit meta extends)`));
        chain.push(parent);
        if (chain.length - 1 > RECIPE_LIMITS.extendsDepth)
            return fail("RECIPE_EXTENDS_DEPTH", `Recipe ${leaf.slug} extends more than ${RECIPE_LIMITS.extendsDepth} levels (${chain.map(recipe => recipe.slug).join(" → ")})`);
        parentId = parentOf(parent);
    }
    return chain;
}
function resolutionChain(store, leaf, admitDuplicates = false) {
    const chain = extendsChain(store, leaf, recipe => recipe.extends, admitDuplicates).reverse();
    const common = commonRecipe(store);
    return common && !chain.some(recipe => recipe.id === common.id) ? [common, ...chain] : chain;
}
const isActive = (item) => RECIPE_ACTIVE_STATUSES.includes(item.status);
/** The key an item takes in the effective recipe: its own id, or the id of the parent item it overrides. */
const overrideKey = (item) => item.overrides ? item.overrides.slice(item.overrides.indexOf("#") + 1) : item.id;
/** A normal preparation default keeps the file readable by older Sclyp and follows inheritance,
 * retirement, history and JSON/Markdown export. Media-specific decisions never enter this rule. */
const BRIEF_ID = "sclyp.studio.source";
function parseBrief(value) {
    const raw = exactKeys(value, "brief", ["format", "preparation"]);
    return { format: oneOf(raw.format, "brief.format", RECIPE_FORMATS), preparation: oneOf(raw.preparation, "brief.preparation", RECIPE_PREPARATIONS) };
}
export function recipeBrief(store, recipe) {
    let chain;
    try {
        chain = resolutionChain(store, recipe);
    }
    catch {
        chain = [recipe];
    }
    if (!chain.some(link => link.items.some(item => overrideKey(item) === BRIEF_ID)))
        return DEFAULT_RECIPE_BRIEF;
    const item = effectiveEntries(chain).get(BRIEF_ID)?.item;
    if (!item || !isActive(item) || item.type !== "default")
        return DEFAULT_RECIPE_BRIEF;
    const format = RECIPE_FORMATS.find(f => f === item.params?.videoFormat) ?? "auto";
    const preparation = RECIPE_PREPARATIONS.find(p => p === item.params?.sourcePreparation) ?? "auto";
    return { format, preparation };
}
/** The recipe after inheritance. Walking root → leaf, a child item with the same id (or `overrides: "slug#id"`) replaces the
 * inherited one whatever its status: a retired override hides it, and a superseded one stays hidden (a child that superseded
 * its own override never brings the parent's old rule back). Items keep their stage order (the leaf's stage order first),
 * inherited before own within a stage. `effectiveHash` (the checklist binding key) = SHA-256 over the active items' operational
 * hashes (`recipeOperationalItem`), so only a change of what an item asks moves it. */
/** The walk of `effectiveRecipe`: per effective key the item that wins (root → leaf; the rules are documented there). */
function effectiveEntries(chain) {
    const items = new Map();
    chain.forEach((link, depth) => {
        for (const item of link.items) {
            const key = overrideKey(item);
            if (item.status === "superseded" && !items.has(key) && link.items.some(other => other.id !== item.id && overrideKey(other) === key))
                continue;
            items.set(key, { item: { ...item, from: link.slug }, depth });
        }
    });
    return items;
}
export function effectiveRecipe(store, handle) {
    const recipe = typeof handle === "string" ? recipeEntry(store, handle).recipe : handle;
    const chain = resolutionChain(store, recipe);
    const stages = [];
    for (const link of [...chain].reverse())
        for (const stage of [...link.stages].sort((a, b) => a.order - b.order))
            if (!stages.some(known => known.id === stage.id))
                stages.push(stage);
    const stageIndex = new Map(stages.map((stage, index) => [stage.id, index]));
    const items = effectiveEntries(chain);
    const byPosition = (a, b) => (stageIndex.get(a.item.stage) ?? stages.length) - (stageIndex.get(b.item.stage) ?? stages.length)
        || a.depth - b.depth || a.item.order - b.item.order || (a.item.id < b.item.id ? -1 : 1);
    const ordered = [...items.values()].sort(byPosition).map(entry => entry.item);
    const leafDepth = chain.length - 1;
    const leaf = chain[leafDepth];
    const holders = new Map([...items.entries()].filter(([, entry]) => entry.depth === leafDepth).map(([key, entry]) => [entry.item.id, key]));
    const shadowed = leaf.items.filter(item => !holders.has(item.id)).map(item => ({ depth: leafDepth,
        item: compact({ ...item, from: leaf.slug, shadowedBy: items.get(overrideKey(item))?.depth === leafDepth ? items.get(overrideKey(item)).item.id : undefined }) }));
    const allItems = shadowed.length ? [...items.values(), ...shadowed].sort(byPosition).map(entry => entry.item) : ordered;
    const active = ordered.filter(isActive);
    const itemHashes = {};
    for (const [key, { item }] of items)
        if (isActive(item))
            itemHashes[key] = recipeSha256(recipeCanonicalJson(recipeOperationalItem(item)));
    return { recipe, chain: chain.map(link => ({ id: link.id, slug: link.slug, revision: link.revision })), stages, items: ordered, active, allItems, itemHashes,
        effectiveHash: recipeEffectiveHash(itemHashes) };
}
export const recipeOperationalItem = (item) => compact({ id: item.id, type: item.type, stage: item.stage, text: item.text, reason: item.reason,
    params: item.params, check: item.check, links: item.links });
/** SHA-256 over the per-item hashes (key = the item's effective key), independent of order. */
export const recipeEffectiveHash = (itemHashes) => recipeSha256(recipeCanonicalJson(Object.keys(itemHashes).sort().map(key => [key, itemHashes[key]])));
/** Keys whose operational content differs between two `itemHashes` (added, removed or changed); empty exactly when the
 * effective hashes are equal. */
export const recipeChangedKeys = (bound, latest) => [...new Set([...Object.keys(bound), ...Object.keys(latest)])].filter(key => bound[key] !== latest[key]).sort();
const folderPath = (store, folderId) => {
    const names = [];
    const seen = new Set();
    for (let id = folderId; id !== null && !seen.has(id);) {
        seen.add(id);
        const folder = store.folders.folders.find(candidate => candidate.id === id);
        if (!folder)
            return names.length ? names.reverse().join(" / ") : null;
        names.push(folder.name);
        id = folder.parentId;
    }
    return names.length ? names.reverse().join(" / ") : null;
};
const slugOf = (store, id) => id === null ? null : byId(store, id)?.slug ?? id;
export function parseRecipesListParams(input) {
    const params = exactKeys(input ?? {}, "params", [], ["folderId", "tag", "includeArchived"]);
    return compact({ folderId: params.folderId === undefined ? undefined : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
        tag: params.tag === undefined ? undefined : matching(params.tag, "tag", TAG_PATTERN),
        includeArchived: params.includeArchived === undefined ? undefined : flag(params.includeArchived, "includeArchived") });
}
/** recipes_list: the folder tree and every recipe with what an agent picks by (description, tags, counts of its own items). */
export function recipesListResult(store, params) {
    const within = (folderId) => {
        if (params.folderId === undefined)
            return true;
        for (let id = folderId, steps = 0; id !== null && steps <= RECIPE_LIMITS.folders; steps++) {
            if (id === params.folderId)
                return true;
            id = store.folders.folders.find(folder => folder.id === id)?.parentId ?? null;
        }
        return false;
    };
    const recipes = store.recipes.map(entry => entry.recipe)
        .filter(recipe => (params.includeArchived || !recipe.archived) && within(recipe.folderId) && (params.tag === undefined || recipe.tags.includes(params.tag)))
        .sort((a, b) => Number(b.slug === RECIPE_COMMON_SLUG) - Number(a.slug === RECIPE_COMMON_SLUG) || (folderPath(store, a.folderId) ?? "").localeCompare(folderPath(store, b.folderId) ?? "") || a.title.localeCompare(b.title))
        .map(recipe => compact({ id: recipe.id, slug: recipe.slug, title: recipe.title, description: recipe.description, brief: recipeBrief(store, recipe), folderId: recipe.folderId,
        folderPath: folderPath(store, recipe.folderId), extends: slugOf(store, recipe.extends), tags: recipe.tags,
        legacySlugs: recipe.legacySlugs.length ? recipe.legacySlugs : undefined, revision: recipe.revision, archived: recipe.archived || undefined,
        counts: { active: recipe.items.filter(isActive).length, draft: recipe.items.filter(item => item.status === "draft").length,
            needsReview: recipe.items.filter(item => item.needsReview && isActive(item)).length }, updatedAt: recipe.updatedAt }));
    return compact({ folders: [...store.folders.folders].sort((a, b) => a.order - b.order).map(folder => ({ ...folder, path: folderPath(store, folder.id) })),
        foldersRevision: store.folders.revision, confirmPolicy: recipeConfirmPolicy(store), recipes,
        unreadable: store.unreadable.length ? store.unreadable : undefined });
}
const handle = (value, path) => typeof value === "string" && (RECIPE_SLUG_PATTERN.test(value) || RECIPE_ID_PATTERN.test(value)) ? value : bad(`${path} must be a recipe slug or id`);
const stageList = (value, path) => list(value, path, RECIPE_LIMITS.stages, (stage, at) => matching(stage, at, RECIPE_STAGE_ID_PATTERN));
const typeList = (value, path) => list(value, path, RECIPE_ITEM_TYPES.length, (type, at) => oneOf(type, at, RECIPE_ITEM_TYPES));
export function parseRecipeReadParams(input) {
    const params = exactKeys(input, "params", ["recipe"], ["stage", "types", "itemIds", "include", "statuses", "inherit", "format", "offset", "limit"]);
    return compact({ recipe: handle(params.recipe, "recipe"),
        stage: params.stage === undefined ? undefined : typeof params.stage === "string" ? stageList([params.stage], "stage") : stageList(params.stage, "stage"),
        types: params.types === undefined ? undefined : typeList(params.types, "types"),
        itemIds: params.itemIds === undefined ? undefined : list(params.itemIds, "itemIds", RECIPE_LIMITS.readLimit, (id, at) => matching(id, at, RECIPE_ITEM_ID_PATTERN)),
        include: params.include === undefined ? undefined : oneOf(params.include, "include", ["active", "all"]),
        statuses: params.statuses === undefined ? undefined : list(params.statuses, "statuses", RECIPE_STATUSES.length, (status, at) => oneOf(status, at, RECIPE_STATUSES)),
        inherit: params.inherit === undefined ? undefined : flag(params.inherit, "inherit"),
        format: params.format === undefined ? undefined : oneOf(params.format, "format", ["items", "text"]),
        offset: params.offset === undefined ? undefined : integer(params.offset, "offset", 0, RECIPE_LIMITS.items),
        limit: params.limit === undefined ? undefined : integer(params.limit, "limit", 1, RECIPE_LIMITS.readLimit) });
}
/** recipe_read: the effective recipe (active items by default), filtered and paged, as items or compact text. */
export function recipeReadResult(store, params) {
    const effective = effectiveRecipe(store, params.recipe);
    const recipe = effective.recipe;
    const statuses = params.statuses ?? (params.include === "all" ? RECIPE_STATUSES : RECIPE_ACTIVE_STATUSES);
    const pool = params.statuses || statuses.some(status => !RECIPE_ACTIVE_STATUSES.includes(status)) ? effective.allItems : effective.items;
    const selected = pool.filter(item => statuses.includes(item.status) && (params.inherit !== false || item.from === recipe.slug)
        && (!params.stage || params.stage.includes(item.stage)) && (!params.types || params.types.includes(item.type)) && (!params.itemIds || params.itemIds.includes(item.id)));
    const offset = params.offset ?? 0;
    const limit = params.limit ?? RECIPE_LIMITS.readLimit;
    const page = selected.slice(offset, offset + limit);
    const head = compact({ id: recipe.id, slug: recipe.slug, title: recipe.title, description: recipe.description, brief: recipeBrief(store, recipe), revision: recipe.revision,
        effectiveHash: effective.effectiveHash, chain: effective.chain.map(link => ({ slug: link.slug, revision: link.revision })),
        folderPath: folderPath(store, recipe.folderId), extends: slugOf(store, recipe.extends), tags: recipe.tags,
        legacySlugs: recipe.legacySlugs.length ? recipe.legacySlugs : undefined, archived: recipe.archived || undefined, confirmPolicy: recipeConfirmPolicy(store),
        stages: effective.stages.map(stage => ({ id: stage.id, title: stage.title })), total: selected.length,
        counts: { active: effective.active.length, draft: effective.active.filter(item => item.status === "draft").length, needsReview: effective.active.filter(item => item.needsReview).length },
        nextOffset: offset + limit < selected.length ? offset + limit : undefined });
    return params.format === "text" ? { ...head, text: renderRecipeText(effective, page, folderPath(store, recipe.folderId)) } : { ...head, items: page };
}
export const RECIPE_LINT_CODES = ["ref-unknown", "prose-override", "path-fragile", "draft-size", "param-conflict"];
/** A draft longer than this reads as a note, not a rule. */
export const RECIPE_LINT_DRAFT_CHARS = 600;
/** More own drafts than this: the user has a long review queue. */
export const RECIPE_LINT_DRAFT_COUNT = 40;
const PROSE_OVERRIDE = [
    /не\s+действу/iu, /не\s+применя/iu, /переопредел/iu, /отменя(?:ет|ется|ют)(?=$|[^\p{L}\p{N}])/iu, /вместо\s+(?:правила|пункта|общего|родительск|основного)/iu,
    /\boverrid(?:e|es|ing)\s+(?:the|rule|item)/iu, /\binstead\s+of\s+(?:the\s+)?(?:rule|item|parent|common)/iu, /\bdoes(?:\s+not|n['’]t)\s+apply\b/iu,
    /(?:^|[^\p{L}\p{N}])(?:замен|отмен|перекрыва|replac|supersed|overrid)\p{L}*\s+(?:(?:правило|пункт|the\s+rule|rule|item)\s+)?[a-z0-9][a-z0-9-]{1,63}#[a-z0-9][a-z0-9._-]{0,63}/iu,
];
/** Absolute or private paths: a drive letter, UNC, the home folder, AppData / %USERPROFILE%. */
const PRIVATE_PATH = /(?:^|[\s"'`(=«])(?:[A-Za-z]:[\\/]|\\\\[^\\\s]+\\|~[\\/]|\/(?:Users|home)\/[^/\s]+\/)|%(?:USERPROFILE|APPDATA|LOCALAPPDATA|HOMEPATH)%|\bAppData[\\/]/u;
/** A per-video output folder (`output/<video>/…`): gone or moved after that video. */
const OUTPUT_FOLDER = /(?:^|[\s"'`(=«\\/])output[\\/][^\\/\s]+[\\/]/u;
/** A script file: runs outside Sclyp. */
const SCRIPT_FILE = /\.(?:py|mjs|cjs|js|ts|ps1|sh|bat|cmd)\b/iu;
export function parseRecipeLintParams(input) {
    const params = exactKeys(input, "params", ["recipe"], ["itemIds"]);
    return compact({ recipe: handle(params.recipe, "recipe"),
        itemIds: params.itemIds === undefined ? undefined : list(params.itemIds, "itemIds", RECIPE_LIMITS.readLimit, (id, at) => matching(id, at, RECIPE_ITEM_ID_PATTERN)) });
}
/** recipe_lint: the warnings of one effective recipe (only those about `itemIds`, and conflicts they take part in, when given). */
export function recipeLintResult(store, params, context = {}) {
    const effective = effectiveRecipe(store, params.recipe);
    const recipe = effective.recipe;
    const warnings = lintEffective(store, effective, context);
    const wanted = params.itemIds ? new Set(params.itemIds) : null;
    const selected = wanted ? warnings.filter(warning => warning.holders ? warning.holders.some(holder => holder.from === recipe.slug && wanted.has(holder.itemId))
        : warning.itemId !== undefined && warning.from === recipe.slug && wanted.has(warning.itemId)) : warnings;
    return { slug: recipe.slug, revision: recipe.revision, total: selected.length, warnings: selected };
}
function lintEffective(store, effective, context) {
    const warnings = [];
    const chain = resolutionChain(store, effective.recipe);
    const parentsOf = (slug) => chain.slice(0, Math.max(0, chain.findIndex(link => link.slug === slug)));
    const recipeOf = (ref) => store.recipes.find(entry => entry.recipe.slug === ref || entry.recipe.legacySlugs.includes(ref))?.recipe;
    for (const item of effective.active) {
        const at = { itemId: item.id, from: item.from };
        if (item.overrides) {
            const [slug, target] = item.overrides.split("#");
            if (!parentsOf(item.from).some(link => link.slug === slug && link.items.some(entry => entry.id === target)))
                warnings.push({ code: "ref-unknown", ...at, message: `overrides ${item.overrides} names no item of a parent recipe (renamed or removed there?)` });
        }
        for (const link of item.links) {
            if (link.kind === "recipe") {
                const [slug, target] = link.ref.split("#");
                const linked = recipeOf(slug);
                if (!linked)
                    warnings.push({ code: "ref-unknown", ...at, message: `the recipe link ${link.ref} names no recipe of the store` });
                else if (target !== undefined && !linked.items.some(entry => entry.id === target))
                    warnings.push({ code: "ref-unknown", ...at, message: `the recipe link ${link.ref} names no item of ${linked.slug}` });
            }
            else if (link.kind === "mcp-tool" && context.toolNames && !context.toolNames.has(link.ref)) {
                warnings.push({ code: "ref-unknown", ...at, message: `the mcp-tool link ${link.ref} names no tool of the Sclyp catalog` });
            }
            const fragile = linkFragility(link.ref);
            if (fragile)
                warnings.push({ code: "path-fragile", ...at, message: `the ${link.kind} link ${link.ref.slice(0, 120)} ${fragile}` });
        }
        for (const [key, value] of Object.entries(item.params ?? {})) {
            const fragile = typeof value === "string" ? linkFragility(value) : null;
            if (fragile)
                warnings.push({ code: "path-fragile", ...at, message: `params.${key} ${fragile}` });
        }
        const words = [item.text, item.reason ?? ""].join("\n");
        if (PRIVATE_PATH.test(words))
            warnings.push({ code: "path-fragile", ...at, message: "the text names an absolute or private path: name the Sclyp object (a link) or a path inside the project" });
        else if (OUTPUT_FOLDER.test(words))
            warnings.push({ code: "path-fragile", ...at, message: "the text names a per-video output folder: it is gone or moved after that video" });
        if (!item.overrides && PROSE_OVERRIDE.some(pattern => pattern.test(words)))
            warnings.push({ code: "prose-override", ...at, message: "the text cancels or replaces another rule in words: give the item overrides \"<parent>#<id>\" (or retire {itemIds} for parent rules that do not apply here)" });
        if (item.status === "draft" && item.text.length > RECIPE_LINT_DRAFT_CHARS)
            warnings.push({ code: "draft-size", ...at, message: `the draft is ${item.text.length} characters: a rule reads in one or two lines; move the detail to reason or split it` });
    }
    const ownDrafts = effective.active.filter(item => item.status === "draft" && item.from === effective.recipe.slug).length;
    if (ownDrafts > RECIPE_LINT_DRAFT_COUNT)
        warnings.push({ code: "draft-size", from: effective.recipe.slug, message: `${ownDrafts} own drafts wait for the user's review: ask the user to confirm or retire them` });
    const byParam = new Map();
    // A pose, grade or cue belongs to a single retained Studio take. Other
    // settings on these checks and ordinary rules still share the global scope.
    const studioItem = /^studio-[0-9a-f]{16}-s[0-9]+-v[0-9]+$/;
    const studioProof = /^studio\.(?:(?:camera|kinetic|motion|cuts|easing|retime|eventsMs|cuesMs)\.\d+|grade\.(?:red|green|blue|vignette))$/;
    for (const item of effective.active)
        for (const [key, value] of Object.entries(item.params ?? {})) {
            if (item.type === "check" && studioItem.test(item.id) && studioProof.test(key))
                continue;
            // Only the named technique's settings are local. Global defaults (e.g. caption gap) still conflict.
            if (item.type === "step" && item.params?.["tech.group"] && item.params["tech.variant"]
                && /^(?:tech\.(?:group|variant|anchor|layers|animation|zone|enter|exit|zoom|accent|direction\.(?:intent|avoid|keep|adapt|enter|accent|exit))|studio\.layout\.\d+)$/.test(key))
                continue;
            const holders = byParam.get(key) ?? [];
            holders.push({ itemId: item.id, from: item.from, value });
            byParam.set(key, holders);
        }
    for (const [key, holders] of byParam)
        if (new Set(holders.map(holder => JSON.stringify(holder.value))).size > 1)
            warnings.push({ code: "param-conflict", message: `params.${key} differs between rules in force: ${holders.map(holder => `${holder.from}#${holder.itemId} = ${JSON.stringify(holder.value)}`).join(", ")}; supersede one or make one override the other`, holders });
    return warnings;
}
/** Why a link ref / param value would break on another machine or after the video, or null. */
function linkFragility(value) {
    if (PRIVATE_PATH.test(value))
        return "names an absolute or private path: it breaks on another machine";
    if (OUTPUT_FOLDER.test(value))
        return "points into a per-video output folder: it is gone or moved after that video";
    if (!/^https?:\/\//iu.test(value) && SCRIPT_FILE.test(value) && /[\\/]|^[^\s]+\.[a-z0-9]+$/iu.test(value))
        return "names a script outside Sclyp: name the Sclyp tool (mcp-tool) or keep the script in a kit";
    return null;
}
const TYPE_WORDS = { step: "step", check: "check", propose: "propose", gate: "gate", default: "default", ban: "ban", asset: "asset" };
const quoteOf = (quote) => `«${quote.length > 300 ? `${quote.slice(0, 300)}…` : quote}»`;
function sourceWords(item) {
    const who = item.source.kind === "user" ? "user" : item.source.author.kind === "agent" ? `agent ${item.source.author.label ?? item.source.author.client}` : "agent";
    return [who, item.source.date, item.source.video, item.source.quote ? quoteOf(item.source.quote) : undefined].filter(Boolean).join(" ");
}
/** Compact Markdown of the selected items (ids in brackets), the `format:"text"` rendering and `read_recipe`'s answer. */
export function renderRecipeText(effective, items, folder = null) {
    const recipe = effective.recipe;
    const lines = [`# ${recipe.title} (${recipe.slug} r${recipe.revision}, effective ${effective.effectiveHash.slice(0, 12)})`];
    if (folder)
        lines.push(`Folder: ${folder}`);
    if (effective.chain.length > 1)
        lines.push(`Inherits: ${[...effective.chain].reverse().map(link => `${link.slug} r${link.revision}`).join(" ← ")}`);
    if (recipe.description)
        lines.push(recipe.description);
    lines.push("Types: step = do in order; propose = put in the proposal; gate = stop for the user's explicit yes; default = use these params unless told otherwise; ban = never; check = verify; asset = use this Sclyp object. draft = an agent note, the user's word wins.");
    let stage = null;
    let section;
    for (const item of items) {
        if (item.stage !== stage) {
            stage = item.stage;
            section = undefined;
            lines.push("", `## ${effective.stages.find(entry => entry.id === stage)?.title ?? stage} (${stage})`);
        }
        if (item.section !== section) {
            section = item.section;
            if (section)
                lines.push(`### ${section}`);
        }
        const status = item.status === "confirmed" ? `confirmed${item.confirmedVia === "agent-quote" ? " by quote" : ""}` : item.status;
        lines.push(`- [${item.id}] ${TYPE_WORDS[item.type]} · ${status}${item.needsReview ? " · needs review" : ""}${item.shadowedBy ? ` · not in force (shadowed by ${item.shadowedBy})` : ""}${item.from !== recipe.slug ? ` · from ${item.from}` : ""} · ${sourceWords(item)}`);
        for (const line of item.text.split("\n"))
            lines.push(`  ${line}`);
        if (item.reason)
            lines.push(`  why: ${item.reason.replace(/\n/g, " ")}`);
        if (item.params && Object.keys(item.params).length)
            lines.push(`  params: ${readableParamKeys(item.params).map(key => `${key}=${String(item.params[key])}`).join(", ")}`);
        if (item.check)
            lines.push(`  check: ${item.check.text.replace(/\n/g, " ")}${item.check.evidence.length ? ` [evidence: ${item.check.evidence.join(", ")}]` : ""}`);
        if (item.links.length)
            lines.push(`  links: ${item.links.map(link => `${link.kind} ${link.ref}${link.note ? ` (${link.note})` : ""}`).join("; ")}`);
        if (item.supersedes.length)
            lines.push(`  supersedes: ${item.supersedes.join(", ")}`);
        if (item.supersededBy)
            lines.push(`  superseded by: ${item.supersededBy}`);
        if (item.retiredReason)
            lines.push(`  retired: ${item.retiredReason.replace(/\n/g, " ")}`);
    }
    if (!items.length)
        lines.push("", "(no items)");
    return lines.join("\n");
}
export function parseRecipeSearchParams(input) {
    const params = exactKeys(input, "params", ["query"], ["recipe", "types", "linkKind", "include", "limit"]);
    return compact({ query: text(params.query, "query", 200), recipe: params.recipe === undefined ? undefined : handle(params.recipe, "recipe"),
        types: params.types === undefined ? undefined : typeList(params.types, "types"),
        linkKind: params.linkKind === undefined ? undefined : oneOf(params.linkKind, "linkKind", RECIPE_LINK_KINDS),
        include: params.include === undefined ? undefined : oneOf(params.include, "include", ["active", "all"]),
        limit: params.limit === undefined ? undefined : integer(params.limit, "limit", 1, RECIPE_LIMITS.searchLimit) });
}
export const recipeSearchNormalize = (value) => value.normalize("NFKC").toLowerCase().replace(/ё/g, "е");
const searchWords = (value) => recipeSearchNormalize(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** recipe_search: items whose text, reason, section, check, params or links hold every word of the query. Across every
 * recipe's own items, or within one effective recipe (`recipe`). */
export function recipeSearchResult(store, params) {
    const words = searchWords(params.query);
    if (!words.length)
        bad("query must hold a letter or digit");
    const phrase = recipeSearchNormalize(params.query.trim());
    const statuses = params.include === "all" ? RECIPE_STATUSES : RECIPE_ACTIVE_STATUSES;
    const pool = params.recipe
        ? effectiveRecipe(store, params.recipe).items.map(item => ({ recipe: recipeEntry(store, params.recipe).recipe, item, from: item.from }))
        : store.recipes.flatMap(entry => entry.recipe.items.map(item => ({ recipe: entry.recipe, item })));
    const matches = pool.flatMap(({ recipe, item, from }) => {
        if (!statuses.includes(item.status) || (params.types && !params.types.includes(item.type)) || (params.linkKind && !item.links.some(link => link.kind === params.linkKind)))
            return [];
        const id = recipeSearchNormalize(item.id);
        const body = recipeSearchNormalize(item.text);
        const rest = recipeSearchNormalize([item.reason, item.section, item.check?.text, ...Object.keys(item.params ?? {}), ...Object.values(item.params ?? {}).map(String),
            ...item.links.map(link => `${link.ref} ${link.note ?? ""}`), item.source.quote].filter(Boolean).join(" \n "));
        let score = 0;
        for (const word of words) {
            const hit = (id.includes(word) ? 3 : 0) + (body.includes(word) ? 2 : 0) + (rest.includes(word) ? 1 : 0);
            if (!hit)
                return [];
            score += hit;
        }
        if (body.includes(phrase))
            score += 2;
        return [compact({ slug: recipe.slug, recipeId: recipe.id, archived: recipe.archived || undefined, itemId: item.id, type: item.type, stage: item.stage, section: item.section, status: item.status,
                needsReview: item.needsReview, from: from && from !== recipe.slug ? from : undefined, text: item.text, score })];
    }).sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug) || a.itemId.localeCompare(b.itemId));
    const limit = params.limit ?? RECIPE_LIMITS.searchLimit;
    return { query: params.query, total: matches.length, matches: matches.slice(0, limit) };
}
export function parseRecipeHistoryParams(input) {
    const params = exactKeys(input, "params", ["recipe"], ["itemId", "fromRevision", "toRevision", "limit"]);
    const result = compact({ recipe: handle(params.recipe, "recipe"), itemId: params.itemId === undefined ? undefined : matching(params.itemId, "itemId", RECIPE_ITEM_ID_PATTERN),
        fromRevision: params.fromRevision === undefined ? undefined : integer(params.fromRevision, "fromRevision", 0, Number.MAX_SAFE_INTEGER),
        toRevision: params.toRevision === undefined ? undefined : integer(params.toRevision, "toRevision", 1, Number.MAX_SAFE_INTEGER),
        limit: params.limit === undefined ? undefined : integer(params.limit, "limit", 1, RECIPE_LIMITS.historyLimit) });
    if (result.fromRevision !== undefined && result.toRevision !== undefined && result.fromRevision >= result.toRevision)
        bad("fromRevision must be below toRevision");
    return result;
}
/** The revision the history must be read after (native `nle_recipe_history_read {fromRevision}`). */
export const recipeHistoryFrom = (params) => params.fromRevision ?? 0;
/** History lines as native returns them (raw JSON; a line that is not a history entry is skipped). */
export function parseRecipeHistory(lines) {
    const entries = [];
    for (const line of lines) {
        let value;
        try {
            value = JSON.parse(line);
        }
        catch {
            continue;
        }
        if (!isRecord(value) || !Number.isSafeInteger(value.revision) || !Array.isArray(value.ops))
            continue;
        let author;
        try {
            author = parseAuthor(value.author, "author", broken);
        }
        catch {
            author = { kind: "system" };
        }
        entries.push(compact({ revision: value.revision, at: typeof value.at === "string" ? value.at : "", author,
            operationId: typeof value.operationId === "string" ? value.operationId : undefined, quote: typeof value.quote === "string" ? value.quote : undefined,
            revertOf: Number.isSafeInteger(value.revertOf) ? value.revertOf : undefined, repair: value.repair === true ? true : undefined,
            ops: value.ops.filter(isRecord).map(op => compact({ op: String(op.op), itemId: typeof op.itemId === "string" ? op.itemId : undefined, before: op.before, after: op.after })) }));
    }
    return entries.sort((a, b) => a.revision - b.revision);
}
/** Per item touched in (from, to]: its state before the first op and after the last one. */
export function recipeHistoryDiff(entries, fromRevision, toRevision) {
    const touched = new Map();
    for (const entry of entries) {
        if (entry.revision <= fromRevision || entry.revision > toRevision)
            continue;
        for (const op of entry.ops) {
            if (op.before === undefined && op.after === undefined)
                continue;
            const key = op.itemId === undefined ? "\u0000meta" : op.itemId;
            const known = touched.get(key);
            if (known)
                known.after = op.after ?? null;
            else
                touched.set(key, { before: op.before ?? null, after: op.after ?? null });
        }
    }
    const STATUS_FIELDS = ["status", "confirmedVia", "confirmation", "supersededBy", "retiredReason", "rev", "updatedAt", "needsReview"];
    const strip = (value) => isRecord(value) ? Object.fromEntries(Object.keys(value).filter(key => !STATUS_FIELDS.includes(key)).map(key => [key, value[key]])) : value;
    return [...touched.entries()].flatMap(([key, { before, after }]) => {
        if (same(before, after))
            return [];
        if (key === "\u0000meta")
            return [{ itemId: null, change: "meta", before, after }];
        const change = before === null ? "added" : after === null ? "removed" : same(strip(before), strip(after)) ? "status" : "changed";
        return [{ itemId: key, change, before, after }];
    });
}
export const RECIPE_DIFF_FIELDS = ["type", "stage", "section", "text", "reason", "params", "check", "links", "overrides", "status", "supersededBy",
    "retiredReason", "needsReview", "order"];
export function recipeItemFieldChanges(before, after) {
    const was = isRecord(before) ? before : {};
    const is = isRecord(after) ? after : {};
    return RECIPE_DIFF_FIELDS.filter(field => !same(was[field] ?? null, is[field] ?? null)).map(field => ({ field, before: was[field] ?? null, after: is[field] ?? null }));
}
export function recipeTextDiff(before, after) {
    const split = (value) => value.match(/\s+|[^\s]+/gu) ?? [];
    const a = split(before);
    const b = split(after);
    const parts = [];
    const push = (kind, text) => {
        const last = parts[parts.length - 1];
        if (last?.kind === kind)
            parts[parts.length - 1] = { kind, text: last.text + text };
        else if (text)
            parts.push({ kind, text });
    };
    let head = 0;
    while (head < a.length && head < b.length && a[head] === b[head])
        head++;
    let tail = 0;
    while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail])
        tail++;
    for (const word of a.slice(0, head))
        push("same", word);
    const x = a.slice(head, a.length - tail);
    const y = b.slice(head, b.length - tail);
    if (x.length * y.length > 4_200_000) {
        push("del", x.join(""));
        push("ins", y.join(""));
    }
    else {
        const width = y.length + 1;
        const table = new Uint16Array((x.length + 1) * width);
        for (let i = x.length - 1; i >= 0; i--)
            for (let j = y.length - 1; j >= 0; j--)
                table[i * width + j] = x[i] === y[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
        let i = 0;
        let j = 0;
        while (i < x.length && j < y.length) {
            if (x[i] === y[j]) {
                push("same", x[i]);
                i++;
                j++;
            }
            else if (table[(i + 1) * width + j] >= table[i * width + j + 1])
                push("del", x[i++]);
            else
                push("ins", y[j++]);
        }
        while (i < x.length)
            push("del", x[i++]);
        while (j < y.length)
            push("ins", y[j++]);
    }
    for (const word of a.slice(a.length - tail))
        push("same", word);
    return parts;
}
/** recipe_history: entries newest first (of one item with `itemId`), or a diff when both revisions are given. */
export function recipeHistoryResult(store, params, history) {
    const recipe = recipeEntry(store, params.recipe).recipe;
    const entries = parseRecipeHistory(history.lines).filter(entry => params.toRevision === undefined || entry.revision <= params.toRevision);
    const head = compact({ slug: recipe.slug, revision: recipe.revision, compactedBefore: history.compactedBefore ?? undefined });
    if (params.fromRevision !== undefined && params.toRevision !== undefined) {
        const diff = recipeHistoryDiff(entries, params.fromRevision, params.toRevision).filter(entry => !params.itemId || entry.itemId === params.itemId);
        return { ...head, fromRevision: params.fromRevision, toRevision: params.toRevision, diff };
    }
    const relevant = entries.filter(entry => !params.itemId || entry.ops.some(op => op.itemId === params.itemId)).reverse();
    const limit = params.limit ?? 20;
    return { ...head, total: relevant.length, entries: relevant.slice(0, limit).map(entry => params.itemId ? { ...entry, ops: entry.ops.filter(op => op.itemId === params.itemId) } : entry) };
}
// ─── read_recipe compatibility ───────────────────────────────────────────────────────────────────────────────────
export function recipeForLegacyName(store, name) {
    const candidates = store.recipes.map(entry => entry.recipe);
    return candidates.find(recipe => recipe.slug === name) ?? candidates.find(recipe => recipe.legacySlugs.includes(name)) ?? null;
}
/** `read_recipe`'s text for a store recipe: the effective active recipe, with how to read it structured. */
export function recipeCompatText(store, recipe) {
    const effective = effectiveRecipe(store, recipe);
    return `Structured: recipe_read {recipe:"${recipe.slug}"} (by stage, type or item; recipe_checklist_start binds this video)\n\n${renderRecipeText(effective, effective.active, folderPath(store, recipe.folderId))}`;
}
const ITEM_ECHO_KEYS = ["rev", "createdAt", "updatedAt", "from", "shadowedBy", "confirmedVia", "confirmation", "supersedes", "supersededBy", "retiredReason"];
const SOURCE_ECHO_KEYS = ["author"];
function withoutEcho(item, path, ignored) {
    const result = { ...item };
    for (const key of ITEM_ECHO_KEYS)
        if (own(result, key)) {
            delete result[key];
            ignored.push(`${path}.${key}`);
        }
    if (isRecord(result.source) && SOURCE_ECHO_KEYS.some(key => own(result.source, key))) {
        const source = { ...result.source };
        for (const key of SOURCE_ECHO_KEYS)
            if (own(source, key)) {
                delete source[key];
                ignored.push(`${path}.source.${key}`);
            }
        result.source = source;
    }
    return result;
}
export const recipeRetireIds = (op) => "itemIds" in op ? op.itemIds : [op.itemId];
const META_KEYS = ["title", "description", "folderId", "extends", "stages", "tags", "archived", "slug", "legacySlugs"];
const revField = (value, path) => integer(value, path, 1, Number.MAX_SAFE_INTEGER);
const quoteField = (value, path) => text(value, path, RECIPE_LIMITS.quote, { multiline: true });
/** recipe_edit parameters (the bridge adds the author). One atomic revision of at most 50 ops. */
export function parseRecipeEditParams(input) {
    const params = exactKeys(input, "params", ["recipe", "ops"], ["quote", "expectedRevision"]);
    const ignored = [];
    const ops = list(params.ops, "ops", RECIPE_LIMITS.ops, (value, path) => {
        if (!isRecord(value))
            return bad(`${path} must be an object`);
        switch (value.op) {
            case "upsert": {
                const op = exactKeys(value, path, ["op", "item"], ["expectedItemRev", "create"]);
                if (op.create !== undefined && op.create !== true)
                    bad(`${path}.create must be true`);
                if ((op.create === true) === (op.expectedItemRev !== undefined))
                    bad(`${path} needs exactly one of create:true (a new item) or expectedItemRev (the rev you read)`);
                if (!isRecord(op.item))
                    bad(`${path}.item must be an object`);
                return compact({ op: "upsert", item: withoutEcho(op.item, `${path}.item`, ignored), create: op.create === true ? true : undefined,
                    expectedItemRev: op.expectedItemRev === undefined ? undefined : revField(op.expectedItemRev, `${path}.expectedItemRev`) });
            }
            case "supersede": {
                const op = exactKeys(value, path, ["op", "oldIds", "item"], ["expectedItemRevs", "quote"]);
                const oldIds = list(op.oldIds, `${path}.oldIds`, 20, (id, at) => matching(id, at, RECIPE_ITEM_ID_PATTERN));
                if (!oldIds.length)
                    bad(`${path}.oldIds must name at least one item`);
                unique(oldIds, `${path}.oldIds`);
                let revs;
                if (op.expectedItemRevs !== undefined) {
                    if (!isRecord(op.expectedItemRevs))
                        bad(`${path}.expectedItemRevs must be {itemId: rev}`);
                    revs = {};
                    for (const key of Object.keys(op.expectedItemRevs)) {
                        if (!oldIds.includes(key))
                            bad(`${path}.expectedItemRevs names ${key}, which is not in oldIds`);
                        revs[key] = revField(op.expectedItemRevs[key], `${path}.expectedItemRevs.${key}`);
                    }
                }
                if (!isRecord(op.item))
                    bad(`${path}.item must be an object`);
                return compact({ op: "supersede", oldIds, item: withoutEcho(op.item, `${path}.item`, ignored), expectedItemRevs: revs, quote: op.quote === undefined ? undefined : quoteField(op.quote, `${path}.quote`) });
            }
            case "retire": {
                if (own(value, "itemIds")) {
                    const op = exactKeys(value, path, ["op", "itemIds", "reason"], ["expectedItemRevs", "quote", "legacy"]);
                    const itemIds = list(op.itemIds, `${path}.itemIds`, RECIPE_LIMITS.ops, (id, at) => matching(id, at, RECIPE_ITEM_ID_PATTERN));
                    if (!itemIds.length)
                        bad(`${path}.itemIds must name at least one item`);
                    unique(itemIds, `${path}.itemIds`);
                    let revs;
                    if (op.expectedItemRevs !== undefined) {
                        if (!isRecord(op.expectedItemRevs))
                            bad(`${path}.expectedItemRevs must be {itemId: rev}`);
                        revs = {};
                        for (const key of Object.keys(op.expectedItemRevs)) {
                            if (!itemIds.includes(key))
                                bad(`${path}.expectedItemRevs names ${key}, which is not in itemIds`);
                            revs[key] = revField(op.expectedItemRevs[key], `${path}.expectedItemRevs.${key}`);
                        }
                    }
                    return compact({ op: "retire", itemIds, reason: text(op.reason, `${path}.reason`, RECIPE_LIMITS.reason, { multiline: true }), expectedItemRevs: revs,
                        quote: op.quote === undefined ? undefined : quoteField(op.quote, `${path}.quote`), legacy: op.legacy === undefined ? undefined : parseLegacy(op.legacy, `${path}.legacy`) });
                }
                const op = exactKeys(value, path, ["op", "itemId", "reason"], ["expectedItemRev", "quote", "legacy"]);
                return compact({ op: "retire", itemId: matching(op.itemId, `${path}.itemId`, RECIPE_ITEM_ID_PATTERN), reason: text(op.reason, `${path}.reason`, RECIPE_LIMITS.reason, { multiline: true }),
                    expectedItemRev: op.expectedItemRev === undefined ? undefined : revField(op.expectedItemRev, `${path}.expectedItemRev`), quote: op.quote === undefined ? undefined : quoteField(op.quote, `${path}.quote`),
                    legacy: op.legacy === undefined ? undefined : parseLegacy(op.legacy, `${path}.legacy`) });
            }
            case "move": {
                const op = exactKeys(value, path, ["op", "itemId"], ["stage", "section", "beforeId", "afterId", "expectedItemRev"]);
                if (op.beforeId !== undefined && op.afterId !== undefined)
                    bad(`${path} takes beforeId or afterId, not both`);
                return compact({ op: "move", itemId: matching(op.itemId, `${path}.itemId`, RECIPE_ITEM_ID_PATTERN),
                    afterId: op.afterId === undefined ? undefined : matching(op.afterId, `${path}.afterId`, RECIPE_ITEM_ID_PATTERN),
                    stage: op.stage === undefined ? undefined : matching(op.stage, `${path}.stage`, RECIPE_STAGE_ID_PATTERN),
                    section: op.section === undefined ? undefined : op.section === null ? null : text(op.section, `${path}.section`, RECIPE_LIMITS.section),
                    beforeId: op.beforeId === undefined ? undefined : matching(op.beforeId, `${path}.beforeId`, RECIPE_ITEM_ID_PATTERN),
                    expectedItemRev: op.expectedItemRev === undefined ? undefined : revField(op.expectedItemRev, `${path}.expectedItemRev`) });
            }
            case "confirm": {
                const op = exactKeys(value, path, ["op", "itemId", "expectedItemRev"], ["quote", "date", "video"]);
                return compact({ op: "confirm", itemId: matching(op.itemId, `${path}.itemId`, RECIPE_ITEM_ID_PATTERN), expectedItemRev: revField(op.expectedItemRev, `${path}.expectedItemRev`),
                    quote: op.quote === undefined ? undefined : quoteField(op.quote, `${path}.quote`), date: op.date === undefined ? undefined : matching(op.date, `${path}.date`, DATE_PATTERN),
                    video: op.video === undefined ? undefined : text(op.video, `${path}.video`, RECIPE_LIMITS.video) });
            }
            case "unconfirm": {
                const op = exactKeys(value, path, ["op", "itemId", "expectedItemRev"]);
                return { op: "unconfirm", itemId: matching(op.itemId, `${path}.itemId`, RECIPE_ITEM_ID_PATTERN), expectedItemRev: revField(op.expectedItemRev, `${path}.expectedItemRev`) };
            }
            case "meta": {
                const op = exactKeys(value, path, ["op"], META_KEYS);
                const patch = {};
                for (const key of META_KEYS)
                    if (own(op, key))
                        patch[key] = op[key];
                if (!Object.keys(patch).length)
                    bad(`${path} changes nothing`);
                return { op: "meta", patch };
            }
            default: return bad(`${path}.op must be upsert, supersede, retire, move, confirm, unconfirm or meta`);
        }
    });
    if (!ops.length)
        bad("ops must hold at least one op");
    return compact({ recipe: handle(params.recipe, "recipe"), ops, quote: params.quote === undefined ? undefined : quoteField(params.quote, "quote"),
        expectedRevision: params.expectedRevision === undefined ? undefined : integer(params.expectedRevision, "expectedRevision", 1, Number.MAX_SAFE_INTEGER),
        ignoredKeys: ignored.length ? ignored : undefined });
}
const isAgent = (author) => author.kind !== "user";
const itemConflict = (item, expected) => fail("RECIPE_ITEM_CONFLICT", `Item ${item.id} is at rev ${item.rev}, not ${expected} (it changed since you read it): current ${JSON.stringify({ rev: item.rev, status: item.status, type: item.type, stage: item.stage, text: item.text.slice(0, 600), ...(item.params ? { params: item.params } : {}) })}. Re-read it (recipe_read {itemIds:["${item.id}"]}) and apply your change to the current item.`);
const RULE_FIELDS = ["type", "stage", "text", "params", "check", "links", "overrides", "reason"];
const clearsReviewOnly = (input) => Object.keys(input).every(key => key === "id" || key === "needsReview") && own(input, "needsReview") && (input.needsReview === false || input.needsReview === null);
const metaOf = (recipe) => ({ slug: recipe.slug, title: recipe.title, description: recipe.description, folderId: recipe.folderId,
    extends: recipe.extends, tags: recipe.tags, legacySlugs: recipe.legacySlugs, autoLegacySlugs: recipe.autoLegacySlugs ?? [], agentLegacySlugs: recipe.agentLegacySlugs ?? [], stages: recipe.stages, archived: recipe.archived });
/** Stages an item of `recipe` may use: its own and every inherited one. */
function knownStages(store, recipe) {
    const ids = new Set(recipe.stages.map(stage => stage.id));
    try {
        for (const link of resolutionChain(store, recipe, true))
            for (const stage of link.stages)
                ids.add(stage.id);
    }
    catch { /* a broken chain: own stages only */ }
    return ids;
}
/** Items `recipe` inherits (for overrides and retiring an inherited item), by id. */
function inheritedItems(store, recipe) {
    const map = new Map();
    try {
        const chain = resolutionChain(store, recipe, true).slice(0, -1);
        for (const link of chain)
            for (const item of link.items)
                map.set(overrideKey(item), { ...item, from: link.slug });
    }
    catch { /* none */ }
    return map;
}
/** An agent's (or the UI's) item fields → a stored item. `existing` keeps what the input leaves out; null clears an optional field. */
function buildItem(input, path, existing, context, stages, inherited, recipeSlug) {
    const allowed = ["id", "type", "stage", "section", "order", "text", "reason", "params", "check", "links", "source", "status", "overrides", "needsReview"];
    const item = exactKeys(input, path, existing ? ["id"] : ["id", "type", "stage", "text"], allowed);
    const id = matching(item.id, `${path}.id`, RECIPE_ITEM_ID_PATTERN);
    const optional = (key, parse, current) => !own(item, key) ? current : item[key] === null ? undefined : parse(item[key], `${path}.${key}`);
    const stage = own(item, "stage") ? matching(item.stage, `${path}.stage`, RECIPE_STAGE_ID_PATTERN) : existing.stage;
    if (!stages.has(stage))
        fail("RECIPE_UNKNOWN_STAGE", `${path}.stage ${stage} is not a stage of this recipe or its parents (${[...stages].join(", ")}); add it with a meta op first`);
    const links = own(item, "links") ? list(item.links, `${path}.links`, RECIPE_LIMITS.links, (link, at) => parseLink(link, at))
        .map(link => carryUnknown(link, existing?.links.find(known => known.kind === link.kind && known.ref === link.ref))) : existing?.links ?? [];
    const kept = keptOf(existing)?.links?.length ?? 0;
    if (own(item, "links") && links.length + kept > RECIPE_LIMITS.links)
        fail("RECIPE_LIMIT", `${path}.links: ${links.length} links plus ${kept} of kinds this Sclyp does not know (kept from a newer Sclyp) exceed ${RECIPE_LIMITS.links}; send at most ${RECIPE_LIMITS.links - kept}`);
    for (const [index, link] of links.entries())
        if (link.kind === "mcp-tool" && context.toolNames && !context.toolNames.has(link.ref))
            fail("RECIPE_UNKNOWN_TOOL", `${path}.links[${index}] names the MCP tool ${link.ref}, which is not in the Sclyp catalog`);
    let source;
    const { author: _author, ...storedSource } = existing?.source ?? { author: null };
    void _author;
    if (own(item, "source") && existing && same(item.source, storedSource))
        source = existing.source;
    else if (own(item, "source")) {
        const raw = exactKeys(item.source, `${path}.source`, ["kind"], ["quote", "date", "video", "legacy"]);
        source = compact({ kind: oneOf(raw.kind, `${path}.source.kind`, ["user", "agent"]),
            quote: raw.quote === undefined ? undefined : quoteField(raw.quote, `${path}.source.quote`),
            date: raw.date === undefined ? context.today : matching(raw.date, `${path}.source.date`, DATE_PATTERN),
            video: raw.video === undefined ? undefined : text(raw.video, `${path}.source.video`, RECIPE_LIMITS.video),
            author: context.author.kind === "system" ? { kind: "user" } : context.author,
            legacy: raw.legacy === undefined ? undefined : parseLegacy(raw.legacy, `${path}.source.legacy`) });
        if (source.kind === "user" && isAgent(context.author) && !source.quote)
            fail("RECIPE_SOURCE_NEEDS_QUOTE", `${path}.source.kind user needs the user's verbatim quote (source.quote); without one write source.kind agent`);
    }
    else
        source = existing?.source ?? { kind: isAgent(context.author) ? "agent" : "user", date: context.today, author: context.author.kind === "system" ? { kind: "user" } : context.author };
    const overrides = optional("overrides", (value, at) => matching(value, at, ITEM_REF_PATTERN), existing?.overrides);
    if (overrides !== undefined) {
        const [slug, target] = overrides.split("#");
        const parent = inherited.get(target);
        if (!parent || parent.from !== slug)
            fail("RECIPE_OVERRIDE_UNKNOWN", `${path}.overrides ${overrides} is no item this recipe inherits`);
        if (slug === recipeSlug)
            bad(`${path}.overrides must name a parent recipe's item`);
    }
    const status = own(item, "status") ? oneOf(item.status, `${path}.status`, ["draft", "confirmed"]) : existing?.status ?? "draft";
    return carryUnknown(compact({
        id, rev: existing ? existing.rev : 1, type: own(item, "type") ? oneOf(item.type, `${path}.type`, RECIPE_ITEM_TYPES) : existing.type, stage,
        section: optional("section", (value, at) => text(value, at, RECIPE_LIMITS.section), existing?.section),
        order: own(item, "order") ? finite(item.order, `${path}.order`) : existing?.order ?? 0,
        text: own(item, "text") ? text(item.text, `${path}.text`, RECIPE_LIMITS.text, { multiline: true }) : existing.text,
        reason: optional("reason", (value, at) => text(value, at, RECIPE_LIMITS.reason, { multiline: true }), existing?.reason),
        params: optional("params", (value, at) => parseParams(value, at), existing?.params),
        check: optional("check", (value, at) => carryUnknown(parseCheck(value, at), existing?.check), existing?.check),
        // A draft never keeps the confirmation of the item it was (the user set a confirmed rule back to draft).
        links, source, status: status, confirmedVia: status === "confirmed" ? existing?.confirmedVia : undefined,
        confirmation: status === "confirmed" ? existing?.confirmation : undefined,
        supersedes: existing?.supersedes ?? [], supersededBy: existing?.supersededBy, overrides,
        retiredReason: existing?.retiredReason, needsReview: optional("needsReview", (value, at) => flag(value, at) || undefined, existing?.needsReview),
        createdAt: existing?.createdAt ?? context.now, updatedAt: context.now,
    }), existing);
}
/** Marks `item` confirmed by `context.author`: the user (a click in Sclyp) or an agent with the user's quote. */
function confirmItem(item, context, policy, quote, date, video, path) {
    if (isAgent(context.author)) {
        if (policy === "ui-only")
            fail("RECIPE_CONFIRM_UI_ONLY", `${path}: only the user confirms items in this store (confirmPolicy ui-only); write it as a draft and ask them to confirm it in Sclyp Recipes`);
        if (!quote || !quote.trim())
            fail("RECIPE_CONFIRM_NEEDS_QUOTE", `${path}: an agent confirms an item only with the user's verbatim words (quote) and the date; without them write status draft`);
    }
    const confirmation = compact({ quote, date: date ?? context.today, video, author: context.author.kind === "system" ? { kind: "user" } : context.author });
    return compact({ ...item, status: "confirmed", confirmedVia: isAgent(context.author) ? "agent-quote" : "user", confirmation, needsReview: undefined });
}
function agentMayChangeConfirmed(item, context, policy, quote, what) {
    if (!item || item.status !== "confirmed" || !isAgent(context.author))
        return;
    if (policy === "ui-only")
        fail("RECIPE_CONFIRM_UI_ONLY", `${what} only in Sclyp Recipes: confirmed rules change only by the user here (confirmPolicy ui-only)`);
    if (!quote || !quote.trim())
        fail("RECIPE_CONFIRMED_NEEDS_QUOTE", `${what} only with the user's verbatim words (quote)`);
}
const bump = (item, context) => ({ ...item, rev: item.rev + 1, updatedAt: context.now });
function nextOrder(items, stage) {
    const orders = items.filter(item => item.stage === stage).map(item => item.order);
    return orders.length ? Math.max(...orders) + 1 : 0;
}
function applyMeta(store, recipe, patch, items, author) {
    const meta = { ...metaOf(recipe) };
    if (own(patch, "title"))
        meta.title = text(patch.title, "meta.title", RECIPE_LIMITS.title);
    if (own(patch, "description"))
        meta.description = text(patch.description, "meta.description", RECIPE_LIMITS.description, { min: 0, multiline: true });
    if (own(patch, "tags"))
        meta.tags = parseTags(patch.tags, "meta.tags");
    if (own(patch, "archived"))
        meta.archived = flag(patch.archived, "meta.archived");
    if (own(patch, "slug")) {
        const slug = matching(patch.slug, "meta.slug", RECIPE_SLUG_PATTERN);
        if (slug !== recipe.slug && (recipe.slug === RECIPE_COMMON_SLUG || slug === RECIPE_COMMON_SLUG))
            fail("RECIPE_SLUG_TAKEN", "The slug common belongs to the common rules");
        if (store.recipes.some(entry => entry.recipe.id !== recipe.id && entry.recipe.slug === slug))
            fail("RECIPE_SLUG_TAKEN", `Another recipe has the slug ${slug}`);
        if (store.recipes.some(entry => entry.recipe.id !== recipe.id && entry.recipe.legacySlugs.includes(slug)))
            fail("RECIPE_SLUG_TAKEN", `Another recipe answers read_recipe to ${slug} (its legacySlugs)`);
        meta.slug = slug;
    }
    if (own(patch, "legacySlugs")) {
        const slugs = parseLegacySlugs(patch.legacySlugs, "meta.legacySlugs");
        const taken = slugs.find(slug => store.recipes.some(entry => entry.recipe.id !== recipe.id && (entry.recipe.legacySlugs.includes(slug) || entry.recipe.slug === slug)));
        if (taken)
            fail("RECIPE_SLUG_TAKEN", `Another recipe already answers to ${taken}`);
        const added = slugs.filter(slug => !meta.legacySlugs.includes(slug));
        meta.legacySlugs = slugs;
        meta.autoLegacySlugs = meta.autoLegacySlugs.filter(slug => slugs.includes(slug));
        meta.agentLegacySlugs = [...meta.agentLegacySlugs.filter(slug => slugs.includes(slug)), ...(author.kind === "user" ? [] : added)];
    }
    // Only a revert restores the marks (they are not recipe_edit meta keys); they stay subsets of the aliases, auto before agent.
    if (own(patch, "autoLegacySlugs"))
        meta.autoLegacySlugs = parseLegacySlugs(patch.autoLegacySlugs, "meta.autoLegacySlugs").filter(slug => meta.legacySlugs.includes(slug));
    if (own(patch, "agentLegacySlugs"))
        meta.agentLegacySlugs = parseLegacySlugs(patch.agentLegacySlugs, "meta.agentLegacySlugs").filter(slug => meta.legacySlugs.includes(slug));
    meta.agentLegacySlugs = meta.agentLegacySlugs.filter(slug => !meta.autoLegacySlugs.includes(slug));
    if (own(patch, "slug") && meta.slug !== recipe.slug && recipeForLegacyName(store, recipe.slug)?.id === recipe.id && !meta.legacySlugs.includes(recipe.slug)) {
        if (meta.legacySlugs.length >= RECIPE_LIMITS.legacySlugs) {
            const dropped = author.kind === "user" ? meta.autoLegacySlugs[0] ?? meta.agentLegacySlugs[0] : undefined;
            if (dropped === undefined)
                fail("RECIPE_LIMIT", author.kind === "user"
                    ? `Recipe ${recipe.slug} answers ${RECIPE_LIMITS.legacySlugs} names set by hand already; remove one in the old names first`
                    : `Recipe ${recipe.slug} answers ${RECIPE_LIMITS.legacySlugs} read_recipe names already; its old slug must stay one of them: drop a name from legacySlugs first`);
            meta.legacySlugs = meta.legacySlugs.filter(slug => slug !== dropped);
            meta.autoLegacySlugs = meta.autoLegacySlugs.filter(slug => slug !== dropped);
            meta.agentLegacySlugs = meta.agentLegacySlugs.filter(slug => slug !== dropped);
        }
        meta.legacySlugs = [...meta.legacySlugs, recipe.slug];
        meta.autoLegacySlugs = [...meta.autoLegacySlugs, recipe.slug];
    }
    if (own(patch, "folderId")) {
        meta.folderId = patch.folderId === null ? null : matching(patch.folderId, "meta.folderId", RECIPE_FOLDER_ID_PATTERN);
        if (meta.folderId !== null && !store.folders.folders.some(folder => folder.id === meta.folderId))
            fail("NOT_FOUND", `No folder ${meta.folderId} (recipes_list)`);
    }
    if (own(patch, "extends")) {
        const parent = patch.extends === null ? null : recipeEntry(store, handle(patch.extends, "meta.extends")).recipe;
        if (parent && recipe.slug === RECIPE_COMMON_SLUG)
            fail("RECIPE_EXTENDS_CYCLE", "The common recipe is the root: it extends nothing");
        if (parent?.id === recipe.id)
            fail("RECIPE_EXTENDS_CYCLE", `Recipe ${recipe.slug} cannot extend itself`);
        meta.extends = parent?.id ?? null;
        extendsChain(store, recipe, candidate => candidate.id === recipe.id ? meta.extends : candidate.extends);
    }
    if (own(patch, "stages")) {
        meta.stages = parseStages(patch.stages, "meta.stages").map((stage, index) => carryUnknown({ ...stage, order: index }, meta.stages.find(known => known.id === stage.id)));
        const pending = { ...recipe, ...meta, items };
        const stages = new Set(meta.stages.map(stage => stage.id));
        for (const stage of knownStages({ ...store, recipes: store.recipes.map(entry => entry.recipe.id === recipe.id ? { ...entry, recipe: pending } : entry) }, pending))
            stages.add(stage);
        const orphan = items.find(item => !stages.has(item.stage));
        if (orphan)
            fail("RECIPE_STAGE_IN_USE", `Item ${orphan.id} uses stage ${orphan.stage}; move it first`);
    }
    return meta;
}
/** Which of the user's words cover which effective key in a recipe_edit batch: the batch quote covers all; an op's quote (or
 * its item's source quote) covers the keys of the items it names. */
function editQuotes(request, items) {
    const byKey = new Map();
    const note = (id, quote) => {
        if (typeof id !== "string" || typeof quote !== "string" || !quote.trim())
            return;
        const named = items.filter(item => item.id === id);
        // An item of this recipe: the keys it takes (its own id, or the parent id it overrides), never the raw id, which may be the
        // key of another rule. No such item: an inherited rule named by its id (retire), whose key is that id.
        if (named.length)
            for (const item of named)
                byKey.set(overrideKey(item), quote);
        else
            byKey.set(id, quote);
    };
    /** The parent rule an op's own `overrides` names: that key, explicitly. */
    const noteKey = (key, quote) => { if (key !== undefined && typeof quote === "string" && quote.trim())
        byKey.set(key, quote); };
    const sourceQuote = (item) => isRecord(item.source) ? item.source.quote : undefined;
    const target = (item) => typeof item.overrides === "string" ? item.overrides.slice(item.overrides.indexOf("#") + 1) : undefined;
    for (const op of request.ops) {
        if (op.op === "upsert") {
            note(op.item.id, sourceQuote(op.item));
            noteKey(target(op.item), sourceQuote(op.item));
        }
        else if (op.op === "supersede") {
            const quote = op.quote ?? sourceQuote(op.item);
            for (const id of op.oldIds)
                note(id, quote);
            note(op.item.id, quote);
            noteKey(target(op.item), quote);
        }
        else if (op.op === "retire")
            for (const id of recipeRetireIds(op))
                note(id, op.quote);
        else if (op.op === "confirm")
            note(op.itemId, op.quote);
    }
    return key => request.quote ?? byKey.get(key);
}
/** Applies one recipe_edit batch to the recipe as read now (atomic: any refused op refuses the batch). The caller writes the
 * result with the file revision it read and re-applies the same request on a store conflict (another session wrote in
 * between): ops carry the item revs they were written against, so an unrelated concurrent edit merges and the same item
 * fails RECIPE_ITEM_CONFLICT. */
export function applyRecipeEdit(store, request, context) {
    const recipe = recipeEntry(store, request.recipe).recipe;
    const policy = recipeConfirmPolicy(store);
    if (request.expectedRevision !== undefined && request.expectedRevision !== recipe.revision)
        fail("RECIPE_REVISION_CONFLICT", `Recipe ${recipe.slug} is at revision ${recipe.revision}, not ${request.expectedRevision}; re-read it`);
    if (request.ops.some(op => op.op === "meta") && request.expectedRevision === undefined)
        bad("A meta op needs expectedRevision (the recipe revision you read)");
    const draft = { recipe, items: recipe.items.map(item => item), ops: [], meta: metaOf(recipe) };
    // What the recipe inherits under the batch's settings so far (a meta op earlier in the batch may repair or change the chain).
    let inheritedFor = null;
    const inheritedNow = () => {
        if (inheritedFor?.meta !== draft.meta)
            inheritedFor = { meta: draft.meta, items: inheritedItems(store, { ...recipe, ...draft.meta, items: draft.items }) };
        return inheritedFor.items;
    };
    const ownIndex = (id) => draft.items.findIndex(item => item.id === id);
    const ownItem = (id, path) => draft.items[ownIndex(id)] ?? fail("NOT_FOUND", `${path}: item ${id} is not in recipe ${recipe.slug}${inheritedNow().has(id) ? ` (it is inherited from ${inheritedNow().get(id).from}: override it with upsert create:true and the same id, or retire it here)` : ""}`);
    const expect = (item, rev) => { if (rev !== undefined && item.rev !== rev)
        itemConflict(item, rev); };
    const put = (next, before, op) => {
        const index = ownIndex(next.id);
        if (index >= 0)
            draft.items[index] = next;
        else
            draft.items.push(next);
        draft.ops.push({ op, itemId: next.id, before, after: next });
    };
    const confirmedNeedsQuote = (item, quote, path, action) => agentMayChangeConfirmed(item, context, policy, quote, `${path}: item ${item.id} is confirmed by the user; ${action} it`);
    const stagesNow = () => knownStages(store, { ...recipe, ...draft.meta, items: draft.items });
    const newItem = (input, path, quote) => {
        const id = matching(input.id, `${path}.id`, RECIPE_ITEM_ID_PATTERN);
        if (ownIndex(id) >= 0)
            fail("RECIPE_ITEM_EXISTS", `${path}: item ${id} exists in recipe ${recipe.slug} (rev ${draft.items[ownIndex(id)].rev}); update it with expectedItemRev`);
        const inherited = inheritedNow();
        let item = buildItem(input, path, null, context, stagesNow(), inherited, recipe.slug);
        if (!own(input, "order"))
            item = { ...item, order: nextOrder(draft.items, item.stage) };
        if (inherited.has(id) && !item.overrides)
            item = { ...item, overrides: `${inherited.get(id).from}#${id}` };
        const shadowed = item.overrides ? inherited.get(overrideKey(item)) : undefined;
        if (shadowed)
            agentMayChangeConfirmed(shadowed, context, policy, item.source.quote ?? quote, `${path}: item ${id} would override the user's confirmed rule ${shadowed.id} of ${shadowed.from}; do it`);
        if (item.status === "confirmed")
            item = confirmItem({ ...item, status: "draft" }, context, policy, item.source.quote ?? quote, item.source.date, item.source.video, path);
        return item;
    };
    request.ops.forEach((op, index) => {
        const path = `ops[${index}]`;
        switch (op.op) {
            case "upsert": {
                if (op.create) {
                    put(newItem(op.item, `${path}.item`, request.quote), null, "create");
                    return;
                }
                const current = ownItem(matching(op.item.id, `${path}.item.id`, RECIPE_ITEM_ID_PATTERN), path);
                expect(current, op.expectedItemRev);
                if (!isActive(current) && clearsReviewOnly(op.item)) {
                    if (current.needsReview)
                        put(bump(compact({ ...current, needsReview: undefined }), context), current, "update");
                    return;
                }
                if (!isActive(current))
                    fail("RECIPE_ITEM_INACTIVE", `${path}: item ${current.id} is ${current.status}; it stays as history — create a new item (or supersede); only needsReview:false may change on it`);
                let next = buildItem(op.item, `${path}.item`, current, context, stagesNow(), inheritedNow(), recipe.slug);
                if (isAgent(context.author) && current.status === "confirmed") {
                    const changedRule = RULE_FIELDS.find(field => !same(current[field], next[field]));
                    if (changedRule)
                        fail("RECIPE_SUPERSEDE_REQUIRED", `${path}: item ${current.id} is confirmed by the user; an agent does not rewrite its ${changedRule} in place. Supersede it: {op:"supersede", oldIds:["${current.id}"], item:{id:"<new id>", …}, quote:"<the user's words>"}`);
                    if (next.status !== "confirmed")
                        confirmedNeedsQuote(current, undefined, path, "unconfirm");
                    if (!same(current.source, next.source))
                        fail("RECIPE_SUPERSEDE_REQUIRED", `${path}: item ${current.id} is confirmed; its source stays as the user gave it`);
                }
                if (next.status === "confirmed" && current.status !== "confirmed")
                    next = confirmItem({ ...next, status: "draft" }, context, policy, next.source.quote ?? request.quote, next.source.date, next.source.video, path);
                if (same({ ...current, updatedAt: "" }, { ...next, updatedAt: "" }))
                    return;
                put(bump(next, context), current, "update");
                return;
            }
            case "supersede": {
                const quote = op.quote ?? request.quote ?? (typeof op.item.source === "object" && op.item.source !== null ? op.item.source.quote : undefined);
                const olds = op.oldIds.map(id => ownItem(id, `${path}.oldIds`));
                for (const old of olds) {
                    expect(old, op.expectedItemRevs?.[old.id]);
                    if (!isActive(old))
                        fail("RECIPE_ITEM_INACTIVE", `${path}: item ${old.id} is already ${old.status}`);
                    confirmedNeedsQuote(old, quote, path, "supersede");
                }
                const input = own(op.item, "stage") ? op.item : { ...op.item, stage: olds[0].stage };
                let created = newItem(input, `${path}.item`, quote);
                if (!own(op.item, "order"))
                    created = { ...created, order: olds[0].order + 0.5 };
                created = { ...created, supersedes: [...new Set([...created.supersedes, ...op.oldIds])] };
                put(created, null, "create");
                for (const old of olds)
                    put(bump(compact({ ...old, status: "superseded", supersededBy: created.id, needsReview: undefined }), context), old, "supersede");
                return;
            }
            case "retire": {
                const quote = op.quote ?? request.quote;
                const bulk = "itemIds" in op;
                for (const [at, itemId] of recipeRetireIds(op).entries()) {
                    const where = bulk ? `${path}.itemIds[${at}]` : path;
                    const expectedRev = "itemIds" in op ? op.expectedItemRevs?.[itemId] : op.expectedItemRev;
                    if (ownIndex(itemId) < 0 && inheritedNow().has(itemId)) {
                        // An inherited rule dropped in this variant: a retired override with the same id hides it.
                        const parent = inheritedNow().get(itemId);
                        expect(parent, expectedRev);
                        confirmedNeedsQuote(parent, quote, where, "retire");
                        const { from, ...base } = parent;
                        const { shadowedBy: _shadowedBy, ...rule } = base;
                        void _shadowedBy;
                        const override = compact({ ...rule, rev: 1, status: "retired", retiredReason: op.reason, overrides: `${from}#${parent.id}`,
                            confirmedVia: undefined, confirmation: undefined, supersededBy: undefined, supersedes: [], order: parent.order, needsReview: undefined,
                            source: compact({ kind: quote ? "user" : isAgent(context.author) ? "agent" : "user", quote, date: context.today, author: context.author.kind === "system" ? { kind: "user" } : context.author,
                                legacy: op.legacy ?? parent.source.legacy }),
                            createdAt: context.now, updatedAt: context.now });
                        put(override, null, "retire");
                        continue;
                    }
                    const current = ownItem(itemId, where);
                    expect(current, expectedRev);
                    if (op.legacy)
                        bad(`${where}.legacy cites where an inherited rule's retirement comes from; an own item keeps its source (cite it in reason)`);
                    if (!isActive(current))
                        fail("RECIPE_ITEM_INACTIVE", `${where}: item ${current.id} is already ${current.status}`);
                    confirmedNeedsQuote(current, quote, where, "retire");
                    put(bump(compact({ ...current, status: "retired", retiredReason: op.reason, needsReview: undefined }), context), current, "retire");
                }
                return;
            }
            case "move": {
                const current = ownItem(op.itemId, path);
                expect(current, op.expectedItemRev);
                const stage = op.stage ?? current.stage;
                if (isAgent(context.author) && current.status === "confirmed" && stage !== current.stage)
                    fail("RECIPE_SUPERSEDE_REQUIRED", `${path}: item ${current.id} is confirmed by the user; an agent does not move it to another stage. Supersede it (section and order may change)`);
                if (!stagesNow().has(stage))
                    fail("RECIPE_UNKNOWN_STAGE", `${path}.stage ${stage} is not a stage of this recipe or its parents`);
                const siblings = draft.items.filter(item => item.stage === stage && item.id !== current.id).sort((a, b) => a.order - b.order);
                let order;
                if (op.beforeId !== undefined) {
                    const at = siblings.findIndex(item => item.id === op.beforeId);
                    if (at < 0)
                        fail("NOT_FOUND", `${path}.beforeId ${op.beforeId} is no item of stage ${stage} in this recipe`);
                    order = at === 0 ? siblings[0].order - 1 : (siblings[at - 1].order + siblings[at].order) / 2;
                }
                else if (op.afterId !== undefined) {
                    const at = siblings.findIndex(item => item.id === op.afterId);
                    if (at < 0)
                        fail("NOT_FOUND", `${path}.afterId ${op.afterId} is no item of stage ${stage} in this recipe`);
                    order = at === siblings.length - 1 ? siblings[at].order + 1 : (siblings[at].order + siblings[at + 1].order) / 2;
                }
                else
                    order = op.stage === undefined || op.stage === current.stage ? current.order : siblings.length ? siblings[siblings.length - 1].order + 1 : 0;
                const section = op.section === undefined ? current.section : op.section ?? undefined;
                const next = compact({ ...current, stage, order, section });
                if (same(next, current))
                    return;
                put(bump(next, context), current, "move");
                return;
            }
            case "confirm": {
                const current = ownItem(op.itemId, path);
                expect(current, op.expectedItemRev);
                if (current.status === "confirmed")
                    return;
                if (!isActive(current))
                    fail("RECIPE_ITEM_INACTIVE", `${path}: item ${current.id} is ${current.status}`);
                put(bump(confirmItem(current, context, policy, op.quote ?? request.quote, op.date, op.video, path), context), current, "confirm");
                return;
            }
            case "unconfirm": {
                if (isAgent(context.author))
                    fail("RECIPE_USER_ONLY", `${path}: only the user withdraws a confirmation (in Sclyp)`);
                const current = ownItem(op.itemId, path);
                expect(current, op.expectedItemRev);
                if (current.status !== "confirmed")
                    return;
                put(bump(compact({ ...current, status: "draft", confirmedVia: undefined, confirmation: undefined }), context), current, "unconfirm");
                return;
            }
            case "meta": {
                const before = draft.meta;
                const after = applyMeta(store, { ...recipe, ...draft.meta }, op.patch, draft.items, context.author);
                if (same(before, after))
                    return;
                draft.meta = after;
                draft.ops.push({ op: "meta", before, after });
                return;
            }
        }
    });
    if (draft.items.length > RECIPE_LIMITS.items)
        fail("RECIPE_LIMIT", `A recipe holds at most ${RECIPE_LIMITS.items} items`);
    const changed = draft.ops.length > 0;
    const next = changed ? { ...recipe, ...draft.meta, items: draft.items, revision: recipe.revision + 1, updatedAt: context.now } : recipe;
    assertNotDuplicate(store, recipe, next);
    if (changed) {
        // The pending recipe must still resolve (stages, parents) and fit the file bound; so must every recipe below it.
        assertPendingResolves(store, recipe, next);
        assertRecipeWritable(next, "The recipe would exceed 1 MiB; retire old items or split it");
        assertConfirmedInForceKept(store, withRecipe(store, next), next, recipe, context, editQuotes(request, [...recipe.items, ...draft.items]));
    }
    const history = historyEntry(next.revision, context, request.quote, draft.ops);
    return { recipe: next, history, changed, changedItemIds: [...new Set(draft.ops.flatMap(op => op.itemId === undefined ? [] : [op.itemId]))] };
}
/** The store with `next` written: in place, or (a renamed duplicate) as a recipe of its own. */
function withRecipe(store, next) {
    const known = store.recipes.some(entry => entry.recipe.id === next.id);
    return { ...store, recipes: known ? store.recipes.map(entry => entry.recipe.id === next.id ? { ...entry, recipe: next } : entry) : [...store.recipes, { recipe: next, fileRevision: "pending" }],
        duplicates: store.duplicates?.filter(entry => entry.recipe.id !== next.id) };
}
/** A duplicate (its slug held by a recipe created first) is written only to rename it. */
function assertNotDuplicate(store, recipe, next) {
    if (store.duplicates?.some(entry => entry.recipe.id === recipe.id) && next.slug === recipe.slug)
        fail("RECIPE_SLUG_TAKEN", `Recipe ${recipe.id} shares the slug ${recipe.slug} with a recipe created first; rename it first: a meta op with a free slug`);
}
function assertPendingResolves(store, recipe, next) {
    const pending = withRecipe(store, next);
    resolutionChain(pending, next);
    if (next.extends === recipe.extends)
        return;
    for (const entry of store.recipes) {
        if (entry.recipe.id === next.id)
            continue;
        try {
            extendsChain(store, entry.recipe);
        }
        catch {
            continue;
        } // Already broken: not this edit's doing.
        try {
            extendsChain(pending, entry.recipe);
        }
        catch (error) {
            if (!(error instanceof RecipeError))
                throw error;
            fail(error.code, `Changing what ${next.slug} extends would break recipe ${entry.recipe.slug}: ${error.message}`);
        }
    }
}
const linkIndexes = new WeakMap();
function linkIndex(recipe) {
    let index = linkIndexes.get(recipe);
    if (index)
        return index;
    const counts = new Map();
    for (const item of recipe.items) {
        const key = overrideKey(item);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    index = new Map();
    for (const item of recipe.items) {
        const key = overrideKey(item);
        const entries = index.get(key) ?? [];
        entries.push({ item, skippable: item.status === "superseded" && counts.get(key) > 1 });
        index.set(key, entries);
    }
    linkIndexes.set(recipe, index);
    return index;
}
/** The item that wins `key` in a chain (root → leaf), exactly as `effectiveEntries` walks it, and the recipe it comes from. */
function winnerOf(chain, key) {
    let winner;
    for (const link of chain)
        for (const entry of linkIndex(link).get(key) ?? []) {
            if (entry.skippable && !winner)
                continue;
            winner = { item: entry.item, link };
        }
    return winner;
}
/** What a confirmed rule is, for the comparison: what it asks and its confirmation (memoized per item value; unchanged items
 * are the same values before and after a write). */
const confirmedContents = new WeakMap();
function confirmedContent(item) {
    let content = confirmedContents.get(item);
    if (content === undefined) {
        content = recipeCanonicalJson([recipeOperationalItem(item), item.confirmedVia ?? null, item.confirmation ?? null]);
        confirmedContents.set(item, content);
    }
    return content;
}
function confirmedInForce(store, recipe, keys, admitDuplicates = false) {
    let chain;
    try {
        chain = resolutionChain(store, recipe, admitDuplicates);
    }
    catch {
        return null;
    }
    const rules = new Map();
    for (const key of keys ?? new Set(chain.flatMap(link => [...linkIndex(link).keys()]))) {
        const winner = winnerOf(chain, key);
        if (winner?.item.status === "confirmed")
            rules.set(key, { itemId: winner.item.id, from: winner.link.slug, origin: winner.link.id, content: confirmedContent(winner.item) });
    }
    return rules;
}
/** Keys whose own winner changed between two versions of one recipe (items compared by value identity). */
function changedOwnKeys(previous, next) {
    const before = linkIndex(previous);
    const after = linkIndex(next);
    const changed = new Set();
    for (const key of new Set([...before.keys(), ...after.keys()])) {
        const was = before.get(key) ?? [];
        const is = after.get(key) ?? [];
        if (was.length !== is.length || was.some((entry, index) => entry.item !== is[index].item || entry.skippable !== is[index].skippable))
            changed.add(key);
    }
    return changed;
}
/** Keys whose winner (item and recipe) differs between a recipe's chain before and after a write; null when either chain does
 * not resolve (then descendants are checked in full). A valid superset for every descendant: their own links do not change. */
function changedChainKeys(before, previous, after, written) {
    let was;
    let is;
    try {
        was = resolutionChain(before, previous, true);
        is = resolutionChain(after, written);
    }
    catch {
        return null;
    }
    const changed = new Set();
    for (const key of new Set([...was, ...is].flatMap(link => [...linkIndex(link).keys()]))) {
        const a = winnerOf(was, key);
        const b = winnerOf(is, key);
        if (a?.item !== b?.item || a?.link.id !== b?.link.id)
            changed.add(key);
    }
    return changed;
}
const chainHolds = (store, recipe, id, admitDuplicates = false) => {
    try {
        return resolutionChain(store, recipe, admitDuplicates).some(link => link.id === id);
    }
    catch {
        return false;
    }
};
function assertConfirmedInForceKept(before, after, written, previous, context, quoteFor) {
    if (!isAgent(context.author))
        return;
    const policy = recipeConfirmPolicy(after);
    const settled = { ...written, items: previous?.items ?? [] };
    const baseline = withRecipe(after, settled);
    const beforeOf = (id) => byId(before, id) ?? before.duplicates?.find(entry => entry.recipe.id === id)?.recipe;
    const check = (recipe, keys) => {
        const own = recipe.id === written.id;
        let old = own && !previous ? null : confirmedInForce(before, own ? previous : beforeOf(recipe.id) ?? recipe, keys, true);
        if (old === null)
            old = confirmedInForce(baseline, own ? settled : recipe, keys);
        if (old === null)
            return;
        const now = confirmedInForce(after, recipe, keys) ?? new Map();
        for (const key of new Set([...old.keys(), ...now.keys()])) {
            const was = old.get(key);
            const is = now.get(key);
            if (was && is && was.content === is.content && was.origin === is.origin)
                continue;
            const rule = (was ?? is);
            const what = !is ? "take the user's confirmed rule" : !was ? "bring the user's confirmed rule" : "change the user's confirmed rule";
            const how = !is ? " out of force" : !was ? " back into force" : "";
            const where = `${rule.itemId}${rule.itemId === key ? "" : ` (key ${key})`} of ${rule.from}${rule.origin === recipe.id ? "" : `, in force in ${recipe.slug}`}`;
            if (policy === "ui-only")
                fail("RECIPE_CONFIRM_UI_ONLY", `This write would ${what} ${where}${how}; under confirmPolicy ui-only only the user does that, in Sclyp Recipes`);
            const quote = quoteFor(key);
            if (!quote || !quote.trim())
                fail("RECIPE_CONFIRMED_NEEDS_QUOTE", `This write would ${what} ${where}${how}; do it only with the user's verbatim words (quote)`);
        }
    };
    check(written, null);
    const legacyName = (name) => Boolean(context.legacyNames?.has(name)) || (previous?.legacySlugs ?? []).includes(name) || written.legacySlugs.includes(name);
    const targetOf = (store, name) => recipeForLegacyName(store, name) ?? (legacyName(name) ? "legacy file" : null);
    for (const name of new Set([previous?.slug, written.slug, ...(previous?.legacySlugs ?? []), ...written.legacySlugs].filter((name) => name !== undefined))) {
        const was = targetOf(before, name);
        const is = targetOf(after, name);
        const id = (target) => target === null ? null : target === "legacy file" ? target : target.id;
        if (id(was) === id(is))
            continue;
        const confirmed = was !== null && was !== "legacy file" && (confirmedInForce(before, was, null, true)?.size ?? 0) > 0;
        if (was !== "legacy file" && !confirmed)
            continue; // Nothing, or a recipe without confirmed rules in force, answered it.
        const label = (target) => target === null ? "nothing" : target === "legacy file" ? "the legacy file" : `recipe ${target.slug}`;
        const what = `This write would make read_recipe {name:"${name}"} serve ${label(is)} instead of ${label(was)}${confirmed ? ", which holds the user's confirmed rules" : ""}`;
        if (policy === "ui-only")
            fail("RECIPE_CONFIRM_UI_ONLY", `${what}; under confirmPolicy ui-only only the user does that, in Sclyp Recipes`);
        const quote = quoteFor(`read_recipe:${name}`);
        if (!quote || !quote.trim())
            fail("RECIPE_CONFIRMED_NEEDS_QUOTE", `${what}; do it only with the user's verbatim words (quote)`);
    }
    const narrow = previous ? previous.extends === written.extends ? changedOwnKeys(previous, written) : changedChainKeys(before, previous, after, written) : null;
    if (narrow && !narrow.size)
        return;
    for (const entry of after.recipes) {
        const recipe = entry.recipe;
        if (recipe.id === written.id)
            continue;
        if (!chainHolds(after, recipe, written.id) && !chainHolds(before, beforeOf(recipe.id) ?? recipe, written.id, true))
            continue;
        check(recipe, narrow);
    }
}
const utf8Length = (value) => { let length = 0; for (const symbol of value) {
    const code = symbol.codePointAt(0);
    length += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
} return length; };
const historyEntry = (revision, context, quote, ops, extra = {}) => compact({ revision, at: context.now, author: context.author, operationId: context.operationId, quote, ...extra, ops });
/** One history line (native appends it after the recipe file is renamed into place). */
export const serializeRecipeHistoryEntry = (entry) => JSON.stringify(fileValue(entry));
export function parseRecipeCreateParams(input) {
    const params = exactKeys(input, "params", ["title"], ["slug", "folderId", "extends", "description", "brief", "tags", "stages", "copyFrom", "legacySlugs", "quote"]);
    return compact({ title: text(params.title, "title", RECIPE_LIMITS.title), slug: params.slug === undefined ? undefined : matching(params.slug, "slug", RECIPE_SLUG_PATTERN),
        brief: params.brief === undefined ? undefined : parseBrief(params.brief),
        folderId: params.folderId === undefined || params.folderId === null ? params.folderId : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
        extends: params.extends === undefined || params.extends === null ? params.extends : handle(params.extends, "extends"),
        description: params.description === undefined ? undefined : text(params.description, "description", RECIPE_LIMITS.description, { min: 0, multiline: true }),
        tags: params.tags === undefined ? undefined : parseTags(params.tags, "tags"), stages: params.stages === undefined ? undefined : parseStages(params.stages, "stages"),
        copyFrom: params.copyFrom === undefined ? undefined : handle(params.copyFrom, "copyFrom"),
        legacySlugs: params.legacySlugs === undefined ? undefined : parseLegacySlugs(params.legacySlugs, "legacySlugs"),
        quote: params.quote === undefined ? undefined : quoteField(params.quote, "quote") });
}
const TRANSLIT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
    о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", і: "i", ї: "yi", є: "ye", ґ: "g" };
export function recipeSlugFromTitle(store, title, reserved = new Set()) {
    const base = Array.from(title.toLowerCase()).map(symbol => TRANSLIT[symbol] ?? symbol).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56).replace(/-+$/g, "");
    const root = RECIPE_SLUG_PATTERN.test(base) && base !== RECIPE_COMMON_SLUG ? base : `recipe-${base || "new"}`.slice(0, 56).replace(/-+$/g, "");
    const taken = (slug) => reserved.has(slug) || store.recipes.some(entry => entry.recipe.slug === slug || entry.recipe.legacySlugs.includes(slug));
    if (!taken(root))
        return root;
    for (let index = 2;; index++)
        if (!taken(`${root}-${index}`))
            return `${root}-${index}`;
}
export function recipeItemIdFromText(taken, source) {
    const words = Array.from(source.toLowerCase()).map(symbol => TRANSLIT[symbol] ?? symbol).join("").split(/[^a-z0-9]+/).filter(Boolean);
    const base = words.slice(0, 4).join("-").slice(0, 40).replace(/-+$/g, "");
    const root = RECIPE_ITEM_ID_PATTERN.test(base) ? base : "item";
    if (!taken.has(root))
        return root;
    for (let index = 2;; index++)
        if (!taken.has(`${root}-${index}`))
            return `${root}-${index}`;
}
/** recipe_create: a new recipe (revision 1). `copyFrom` copies another recipe's active own items as drafts (their sources kept). */
export function createRecipe(store, request, context, id, briefLabel = "Формат видео и подготовка материала для проб") {
    matching(id, "id", RECIPE_ID_PATTERN);
    if (store.recipes.length + store.unreadable.length >= RECIPE_LIMITS.recipes)
        fail("RECIPE_LIMIT", `The store holds ${RECIPE_LIMITS.recipes} recipes; archive or delete one first`);
    if (store.recipes.some(entry => entry.recipe.id === id))
        fail("RECIPE_EXISTS", `Recipe ${id} exists`);
    const slug = request.slug ?? recipeSlugFromTitle(store, request.title, context.legacyNames);
    if (slug === RECIPE_COMMON_SLUG || store.recipes.some(entry => entry.recipe.slug === slug || entry.recipe.legacySlugs.includes(slug)))
        fail("RECIPE_SLUG_TAKEN", `A recipe already answers to ${slug}`);
    const legacy = request.legacySlugs ?? [];
    const takenLegacy = legacy.find(name => store.recipes.some(entry => entry.recipe.slug === name || entry.recipe.legacySlugs.includes(name)));
    if (takenLegacy)
        fail("RECIPE_SLUG_TAKEN", `Another recipe already answers to ${takenLegacy}`);
    const folderId = request.folderId ?? null;
    if (folderId !== null && !store.folders.folders.some(folder => folder.id === folderId))
        fail("NOT_FOUND", `No folder ${folderId} (recipes_list)`);
    const parent = request.extends ? recipeEntry(store, request.extends).recipe : null;
    const source = request.copyFrom ? recipeEntry(store, request.copyFrom).recipe : null;
    const items = (source?.items ?? []).filter(isActive).map(item => compact({ ...item, rev: 1, status: "draft", confirmedVia: undefined, confirmation: undefined,
        supersedes: [], supersededBy: undefined, overrides: undefined, createdAt: context.now, updatedAt: context.now }));
    const recipe = { schema: 1, id, slug, title: request.title, description: request.description ?? "", folderId, extends: parent?.id ?? null,
        tags: request.tags ?? [], legacySlugs: legacy, ...(isAgent(context.author) && legacy.length ? { agentLegacySlugs: legacy } : {}), stages: (request.stages ?? source?.stages ?? RECIPE_DEFAULT_STAGES).map((stage, index) => ({ ...stage, order: index })),
        items, revision: 1, createdAt: context.now, updatedAt: context.now, archived: false };
    const pending = { ...store, recipes: [...store.recipes, { recipe, fileRevision: "absent" }] };
    extendsChain(pending, recipe);
    const stages = knownStages(pending, recipe);
    const brief = request.brief ?? (source && recipeBrief(store, source));
    if (brief && !same(brief, recipeBrief(pending, recipe))) {
        const index = items.findIndex(item => item.id === BRIEF_ID);
        if (index >= 0 && items[index].type !== "default")
            bad(`A copied rule already uses ${BRIEF_ID}`);
        const rule = buildItem({ id: BRIEF_ID, type: "default", stage: "prepare", text: briefLabel,
            params: { videoFormat: brief.format, sourcePreparation: brief.preparation } }, "brief", null, context, stages, new Map(), slug);
        const chosen = isAgent(context.author) ? rule : confirmItem(rule, context, recipeConfirmPolicy(store), undefined, undefined, undefined, "brief");
        if (index < 0)
            items.unshift(chosen);
        else
            items[index] = chosen;
    }
    const orphan = items.find(item => !stages.has(item.stage));
    if (orphan)
        fail("RECIPE_STAGE_IN_USE", `Copied item ${orphan.id} uses stage ${orphan.stage}, which the new recipe does not have`);
    assertRecipeWritable(recipe, "The recipe would exceed 1 MiB");
    assertConfirmedInForceKept(store, pending, recipe, null, context, () => request.quote);
    const { items: _items, ...meta } = recipe;
    void _items;
    return { recipe, history: historyEntry(1, context, request.quote, [{ op: "recipe-create", after: compact({ ...meta, copyFrom: source?.slug }) },
            ...items.map(item => ({ op: "create", itemId: item.id, before: null, after: item }))]) };
}
export function parseRecipeFolderParams(input) {
    const params = exactKeys(input, "params", ["action"], ["folderId", "name", "parentId", "expectedRevision"]);
    const action = oneOf(params.action, "action", ["create", "rename", "move", "delete"]);
    const request = compact({ action, folderId: params.folderId === undefined ? undefined : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
        name: params.name === undefined ? undefined : text(params.name, "name", RECIPE_LIMITS.folderName),
        parentId: params.parentId === undefined || params.parentId === null ? params.parentId : matching(params.parentId, "parentId", RECIPE_FOLDER_ID_PATTERN),
        expectedRevision: params.expectedRevision === undefined ? undefined : integer(params.expectedRevision, "expectedRevision", 0, Number.MAX_SAFE_INTEGER) });
    if (action === "create" && request.name === undefined)
        bad("create needs a name");
    if (action !== "create" && request.folderId === undefined)
        bad(`${action} needs folderId`);
    if (action === "rename" && request.name === undefined)
        bad("rename needs a name");
    if (action === "move" && !own(params, "parentId"))
        bad("move needs parentId (null for the top level)");
    if (action !== "create" && request.expectedRevision === undefined)
        bad(`${action} needs expectedRevision (foldersRevision from recipes_list)`);
    return request;
}
/** recipe_folder: the folder tree (depth ≤ 4, ≤ 200 folders; a folder is deleted only when empty). */
export function applyRecipeFolder(store, request, newId) {
    const file = store.folders;
    if (request.expectedRevision !== undefined && request.expectedRevision !== file.revision)
        fail("RECIPE_REVISION_CONFLICT", `The folders are at revision ${file.revision}, not ${request.expectedRevision}; re-read recipes_list`);
    const folders = file.folders.map(folder => ({ ...folder }));
    const find = (id) => folders.find(folder => folder.id === id) ?? fail("NOT_FOUND", `No folder ${id}`);
    const depth = (id) => { let count = 0; for (let at = id; at !== null && count <= RECIPE_LIMITS.folders; count++)
        at = folders.find(folder => folder.id === at)?.parentId ?? null; return count; };
    const height = (id) => 1 + Math.max(0, ...folders.filter(folder => folder.parentId === id).map(folder => height(folder.id)));
    const parentOk = (parentId, moving) => {
        if (parentId === null)
            return;
        find(parentId);
        for (let at = parentId; at !== null; at = folders.find(folder => folder.id === at)?.parentId ?? null)
            if (at === moving)
                fail("RECIPE_FOLDER_CYCLE", "A folder cannot move into itself");
        if (depth(parentId) + (moving ? height(moving) : 1) > RECIPE_LIMITS.folderDepth)
            fail("RECIPE_LIMIT", `Folders nest at most ${RECIPE_LIMITS.folderDepth} deep`);
    };
    let folderId = request.folderId ?? newId;
    switch (request.action) {
        case "create": {
            matching(newId, "folderId", RECIPE_FOLDER_ID_PATTERN);
            if (folders.length >= RECIPE_LIMITS.folders)
                fail("RECIPE_LIMIT", `The store holds at most ${RECIPE_LIMITS.folders} folders`);
            const parentId = request.parentId ?? null;
            parentOk(parentId, null);
            folderId = newId;
            folders.push({ id: newId, name: request.name, parentId, order: Math.max(-1, ...folders.filter(folder => folder.parentId === parentId).map(folder => folder.order)) + 1 });
            break;
        }
        case "rename": {
            const folder = find(folderId);
            if (folder.name === request.name)
                return { folders: file, folderId, changed: false };
            folder.name = request.name;
            break;
        }
        case "move": {
            const folder = find(folderId);
            const parentId = request.parentId ?? null;
            if (folder.parentId === parentId)
                return { folders: file, folderId, changed: false };
            parentOk(parentId, folderId);
            folder.parentId = parentId;
            folder.order = Math.max(-1, ...folders.filter(other => other.parentId === parentId && other.id !== folderId).map(other => other.order)) + 1;
            break;
        }
        case "delete": {
            find(folderId);
            if (folders.some(folder => folder.parentId === folderId))
                fail("RECIPE_FOLDER_NOT_EMPTY", "The folder holds folders; move or delete them first");
            const inside = store.recipes.filter(entry => entry.recipe.folderId === folderId);
            if (inside.length)
                fail("RECIPE_FOLDER_NOT_EMPTY", `The folder holds recipes (${inside.map(entry => entry.recipe.slug).join(", ")}); move them first (recipe_edit meta folderId)`);
            folders.splice(folders.findIndex(folder => folder.id === folderId), 1);
            break;
        }
    }
    return { folders: carryUnknown(compact({ version: 1, revision: file.revision + 1, confirmPolicy: file.confirmPolicy, folders }), file), folderId, changed: true };
}
export function parseRecipeRevertParams(input) {
    const params = exactKeys(input, "params", ["recipe"], ["toRevision", "historyRevision", "quote"]);
    if ((params.toRevision === undefined) === (params.historyRevision === undefined))
        bad("Give exactly one of toRevision (undo everything after it) or historyRevision (undo that one entry)");
    return compact({ recipe: handle(params.recipe, "recipe"),
        toRevision: params.toRevision === undefined ? undefined : integer(params.toRevision, "toRevision", 1, Number.MAX_SAFE_INTEGER),
        historyRevision: params.historyRevision === undefined ? undefined : integer(params.historyRevision, "historyRevision", 1, Number.MAX_SAFE_INTEGER),
        quote: params.quote === undefined ? undefined : quoteField(params.quote, "quote") });
}
/** The revision whose later history a revert reads. */
export const recipeRevertFrom = (request) => (request.toRevision ?? request.historyRevision - 1);
/** recipe_revert: undo as a NEW revision (history is never rewritten). `toRevision` restores every item and the meta as they
 * were at that revision (items created later are removed); `historyRevision` undoes that one entry, refused per item when
 * the item changed since (RECIPE_ITEM_CONFLICT). Restored items get a new rev. An agent's revert that changes a confirmed
 * item or brings a confirmed state back needs the user's quote (refused under ui-only); a restored confirmation is re-stamped
 * as the agent's (`agent-quote`), and a range holding the user's `unconfirm` is refused (RECIPE_USER_ONLY). */
export function revertRecipe(store, request, history, context) {
    const recipe = recipeEntry(store, request.recipe).recipe;
    const entries = parseRecipeHistory(history.lines);
    const target = request.toRevision ?? request.historyRevision;
    if (target > recipe.revision || (request.toRevision !== undefined && target === recipe.revision))
        bad(`Recipe ${recipe.slug} is at revision ${recipe.revision}; nothing to revert`);
    const range = request.toRevision !== undefined ? entries.filter(entry => entry.revision > target) : entries.filter(entry => entry.revision === target);
    const expectedFirst = request.toRevision !== undefined ? target + 1 : target;
    if (!range.length || range[0].revision !== expectedFirst || (history.compactedBefore !== null && history.compactedBefore > expectedFirst))
        fail("RECIPE_HISTORY_COMPACTED", `The history no longer holds revision ${expectedFirst} of ${recipe.slug}`);
    if (range.some(entry => entry.repair))
        fail("RECIPE_HISTORY_GAP", `A crash left a gap in ${recipe.slug}'s history after revision ${target}; edit the items instead`);
    const policy = recipeConfirmPolicy(store);
    const agent = isAgent(context.author);
    const withdrawal = (op) => op.op === "unconfirm"
        || (op.op === "update" && isRecord(op.before) && op.before.status === "confirmed" && isRecord(op.after) && op.after.status === "draft");
    const withdrawn = agent ? range.find(entry => entry.author.kind === "user" && entry.ops.some(withdrawal)) : undefined;
    if (withdrawn)
        fail("RECIPE_USER_ONLY", `Revision ${withdrawn.revision} of ${recipe.slug} is the user withdrawing a confirmation in Sclyp; only the user reverts it`);
    // Per item: its state before the first op of the range (toRevision), or the entry's before/after (historyRevision).
    const restore = new Map();
    let meta = null;
    for (const entry of range)
        for (const op of entry.ops) {
            if (op.op === "recipe-create" || op.op === "seed")
                continue;
            if (op.op === "meta") {
                if (!meta)
                    meta = { before: op.before, after: op.after };
                else
                    meta.after = op.after;
                continue;
            }
            if (op.itemId === undefined || (op.before === undefined && op.after === undefined))
                continue;
            const known = restore.get(op.itemId);
            if (known)
                known.after = op.after ?? null;
            else
                restore.set(op.itemId, { before: op.before ?? null, after: op.after ?? null });
        }
    const items = recipe.items.map(item => item);
    const ops = [];
    for (const [itemId, { before, after }] of restore) {
        const index = items.findIndex(item => item.id === itemId);
        const current = index >= 0 ? items[index] : null;
        if (request.historyRevision !== undefined) {
            const expectedNow = after === null ? null : after;
            if ((expectedNow === null) !== (current === null) || (current && expectedNow && current.rev !== expectedNow.rev))
                return current ? itemConflict(current, expectedNow?.rev ?? 0) : fail("RECIPE_ITEM_CONFLICT", `Item ${itemId} was removed since revision ${target}`);
        }
        const previous = before === null ? null : parseItem(before, `history.${itemId}`);
        const differs = !same(current && { ...current, rev: 0, updatedAt: "" }, previous && { ...previous, rev: 0, updatedAt: "" });
        if (!differs)
            continue;
        if (agent && current?.status === "confirmed" && previous?.status === "draft" && same(recipeOperationalItem(current), recipeOperationalItem(previous)))
            fail("RECIPE_USER_ONLY", `Reverting would only withdraw the user's confirmation of ${itemId}; only the user does that (in Sclyp)`);
        agentMayChangeConfirmed(current, context, policy, request.quote, `Reverting changes the user-confirmed item ${itemId}; do it`);
        agentMayChangeConfirmed(previous, context, policy, request.quote, `Reverting brings back the confirmed item ${itemId}; do it`);
        if (previous === null) {
            if (current) {
                items.splice(index, 1);
                ops.push({ op: "remove", itemId, before: current, after: null });
            }
            continue;
        }
        // An agent never writes the user's confirmation: a confirmed state comes back stamped as the agent's, with the quote.
        const restored = agent && previous.status === "confirmed"
            ? confirmItem(compact({ ...previous, status: "draft", confirmedVia: undefined, confirmation: undefined }), context, policy, request.quote, undefined, undefined, `history.${itemId}`)
            : previous;
        const next = { ...restored, rev: (current?.rev ?? restored.rev) + 1, updatedAt: context.now };
        if (current && same({ ...current, rev: 0, updatedAt: "" }, { ...next, rev: 0, updatedAt: "" }))
            continue;
        if (index >= 0)
            items[index] = next;
        else
            items.push(next);
        ops.push({ op: "restore", itemId, before: current, after: next });
    }
    let nextMeta = metaOf(recipe);
    if (meta && isRecord(meta.before)) {
        if (request.historyRevision !== undefined && !same(meta.after, metaOf(recipe)))
            fail("RECIPE_REVISION_CONFLICT", `The recipe settings changed since revision ${target}`);
        const restored = applyMeta(store, recipe, meta.before, items, context.author);
        if (!same(restored, nextMeta)) {
            ops.push({ op: "meta", before: nextMeta, after: restored });
            nextMeta = restored;
        }
    }
    if (!ops.length)
        return { recipe, history: historyEntry(recipe.revision, context, request.quote, []), changed: false, changedItemIds: [] };
    const next = { ...recipe, ...nextMeta, items, revision: recipe.revision + 1, updatedAt: context.now };
    assertNotDuplicate(store, recipe, next);
    assertPendingResolves(store, recipe, next);
    assertConfirmedInForceKept(store, withRecipe(store, next), next, recipe, context, () => request.quote);
    return { recipe: next, history: historyEntry(next.revision, context, request.quote, ops, { revertOf: target }), changed: true,
        changedItemIds: ops.flatMap(op => op.itemId === undefined ? [] : [op.itemId]) };
}
export const RECIPE_BUNDLE_FORMAT = "sclyp-recipes";
export const RECIPE_BUNDLE_INLINE_BYTES = 1_048_576;
export function parseRecipeExportParams(input) {
    const params = exactKeys(input ?? {}, "params", [], ["recipe", "folderId", "format", "history", "inherit"]);
    const result = compact({ recipe: params.recipe === undefined ? undefined : handle(params.recipe, "recipe"),
        folderId: params.folderId === undefined ? undefined : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
        format: params.format === undefined ? undefined : oneOf(params.format, "format", ["json", "markdown"]),
        history: params.history === undefined ? undefined : flag(params.history, "history"),
        inherit: params.inherit === undefined ? undefined : flag(params.inherit, "inherit") });
    if ((result.recipe === undefined) === (result.folderId === undefined))
        bad("Give exactly one of recipe (one recipe) or folderId (a folder with its subfolders)");
    if (result.history && result.format === "markdown")
        bad("history goes only into a json bundle");
    if (result.inherit !== undefined && result.format !== "markdown")
        bad("inherit applies to the markdown rendering (a bundle holds each recipe's own items)");
    return result;
}
/** What an export takes: one recipe, or every recipe of a folder and its subfolders, archived ones too (a bundle is a backup). */
export function recipeExportSelection(store, params) {
    if (params.recipe !== undefined) {
        const recipe = recipeEntry(store, params.recipe).recipe;
        return { recipes: [recipe], folders: [], name: recipe.title };
    }
    const all = store.folders.folders;
    const root = all.find(folder => folder.id === params.folderId) ?? fail("NOT_FOUND", `No folder ${params.folderId} (recipes_list)`);
    const ids = new Set([root.id]);
    for (let grew = true; grew;) {
        grew = false;
        for (const folder of all)
            if (folder.parentId !== null && ids.has(folder.parentId) && !ids.has(folder.id)) {
                ids.add(folder.id);
                grew = true;
            }
    }
    const depthOf = (id) => { let depth = 0; for (let at = id; at !== null && at !== root.id && depth <= RECIPE_LIMITS.folders; depth++)
        at = all.find(folder => folder.id === at)?.parentId ?? null; return depth; };
    const folders = all.filter(folder => ids.has(folder.id)).sort((a, b) => depthOf(a.id) - depthOf(b.id) || a.order - b.order)
        .map(folder => ({ id: folder.id, name: folder.name, parentId: folder.id === root.id ? null : folder.parentId, order: folder.order }));
    const recipes = store.recipes.map(entry => entry.recipe).filter(recipe => recipe.folderId !== null && ids.has(recipe.folderId))
        .sort((a, b) => (folderPath(store, a.folderId) ?? "").localeCompare(folderPath(store, b.folderId) ?? "") || a.title.localeCompare(b.title));
    return { recipes, folders, name: root.name };
}
/** The bundle of a selection; `histories` (by recipe id) when the export asks for history. */
export function buildRecipeBundle(store, selection, exportedAt, histories) {
    return { format: RECIPE_BUNDLE_FORMAT, version: 1, exportedAt, folders: selection.folders,
        recipes: selection.recipes.map(recipe => compact({ recipe, extendsSlug: recipe.extends === null ? null : byId(store, recipe.extends)?.slug ?? null,
            history: histories?.get(recipe.id) })) };
}
export const serializeRecipeBundle = (bundle) => `${JSON.stringify({ format: bundle.format, version: bundle.version,
    exportedAt: bundle.exportedAt, folders: bundle.folders,
    recipes: bundle.recipes.map(entry => compact({ recipe: orderedRecipe(entry.recipe), extendsSlug: entry.extendsSlug, history: entry.history })) }, null, 2)}\n`;
const unusable = (message) => fail("RECIPE_BUNDLE_INVALID", message);
/** A bundle as a file or MCP holds it (JSON text or the parsed value). Every recipe is checked as a recipe file is; history
 * entries that are not entries are dropped. Fails RECIPE_BUNDLE_INVALID. */
export function parseRecipeBundle(input) {
    let value = input;
    if (typeof input === "string") {
        try {
            value = JSON.parse(input.charCodeAt(0) === 0xfeff ? input.slice(1) : input);
        }
        catch {
            return unusable("The file is not JSON");
        }
    }
    const bundle = exactKeys(value, "bundle", ["format", "version", "recipes"], ["exportedAt", "folders"], unusable);
    if (bundle.format !== RECIPE_BUNDLE_FORMAT)
        unusable(`bundle.format must be ${RECIPE_BUNDLE_FORMAT} (a Sclyp recipes export)`);
    if (bundle.version !== 1)
        unusable("bundle.version must be 1 (a newer Sclyp wrote it?)");
    const folders = list(bundle.folders ?? [], "bundle.folders", RECIPE_LIMITS.folders, (folder, at) => {
        const entry = exactKeys(folder, at, ["id", "name", "parentId", "order"], [], unusable);
        return { id: matching(entry.id, `${at}.id`, RECIPE_FOLDER_ID_PATTERN, unusable), name: text(entry.name, `${at}.name`, RECIPE_LIMITS.folderName, { fault: unusable }),
            parentId: entry.parentId === null ? null : matching(entry.parentId, `${at}.parentId`, RECIPE_FOLDER_ID_PATTERN, unusable), order: finite(entry.order, `${at}.order`, unusable) };
    }, unusable);
    unique(folders.map(folder => folder.id), "bundle.folders", unusable);
    for (const folder of folders) {
        if (folder.parentId !== null && !folders.some(other => other.id === folder.parentId))
            unusable(`bundle folder ${folder.id} names a parent the bundle does not hold`);
        const seen = new Set();
        for (let at = folder.id; at !== null; at = folders.find(other => other.id === at)?.parentId ?? null) {
            if (seen.has(at))
                unusable("bundle folders form a cycle");
            seen.add(at);
        }
    }
    const recipes = list(bundle.recipes, "bundle.recipes", RECIPE_LIMITS.recipes, (raw, at) => {
        const entry = exactKeys(raw, at, ["recipe", "extendsSlug"], ["history"], unusable);
        let recipe;
        try {
            recipe = parseRecipeValue(entry.recipe);
        }
        catch (error) {
            if (error instanceof RecipeError)
                return unusable(`${at}: ${error.message}`);
            throw error;
        }
        return compact({ recipe, extendsSlug: entry.extendsSlug === null ? null : matching(entry.extendsSlug, `${at}.extendsSlug`, RECIPE_SLUG_PATTERN, unusable),
            history: entry.history === undefined ? undefined : parseRecipeHistory(list(entry.history, `${at}.history`, 100_000, line => JSON.stringify(line), unusable)) });
    }, unusable);
    if (!recipes.length)
        unusable("The bundle holds no recipes");
    unique(recipes.map(entry => entry.recipe.id), "bundle.recipes (ids)", unusable);
    unique(recipes.map(entry => entry.recipe.slug), "bundle.recipes (slugs)", unusable);
    return { format: RECIPE_BUNDLE_FORMAT, version: 1, exportedAt: bundle.exportedAt === undefined ? "" : isoTime(bundle.exportedAt, "bundle.exportedAt", unusable), folders, recipes };
}
export function parseRecipeImportParams(input) {
    const params = exactKeys(input, "params", ["bundle"], ["folderId", "keepStatuses", "quote"]);
    return compact({ bundle: parseRecipeBundle(params.bundle),
        folderId: params.folderId === undefined || params.folderId === null ? params.folderId : matching(params.folderId, "folderId", RECIPE_FOLDER_ID_PATTERN),
        keepStatuses: params.keepStatuses === undefined ? undefined : flag(params.keepStatuses, "keepStatuses"),
        quote: params.quote === undefined ? undefined : quoteField(params.quote, "quote") });
}
/** What an import changed on the way in (the UI words each kind; `text` is the agents' English). `slug`: the imported recipe's
 * new slug; `ref`: what the note is about (its old slug, a parent, an item, legacy names, stages). */
export const RECIPE_IMPORT_NOTE_KINDS = ["slug-renamed", "common-renamed", "extends-store", "extends-dropped", "override-dropped", "stage-added",
    "legacy-dropped", "legacy-kept", "replaces-confirmed", "history-in-file"];
/** The label of a quote an imported file attributes to someone, kept in the item's «why» (`reason`) when the import does not
 * keep statuses: the file's word, never the user's confirmation (store data is Russian, as the seeded stage titles). */
export const RECIPE_IMPORT_QUOTE_LABEL = "Цитата из файла (не подтверждена):";
export function planRecipeImport(store, request, context, newId) {
    if (isAgent(context.author) && request.keepStatuses)
        fail("RECIPE_USER_ONLY", "keepStatuses keeps confirmations; only the user imports that way, in Sclyp Recipes");
    const bundle = request.bundle;
    const notes = [];
    const note = (kind, slug, ref, words) => { notes.push({ kind, slug, ref, text: words }); };
    const target = request.folderId ?? null;
    if (target !== null && !store.folders.folders.some(folder => folder.id === target))
        fail("NOT_FOUND", `No folder ${target} (recipes_list)`);
    if (store.recipes.length + store.unreadable.length + bundle.recipes.length > RECIPE_LIMITS.recipes)
        fail("RECIPE_LIMIT", `The store holds at most ${RECIPE_LIMITS.recipes} recipes; this import would make ${store.recipes.length + store.unreadable.length + bundle.recipes.length}`);
    // The bundle's folders under the chosen one (new ids; parents placed before their children).
    const folders = store.folders.folders.map(folder => ({ ...folder }));
    const folderIds = new Map();
    if (folders.length + bundle.folders.length > RECIPE_LIMITS.folders)
        fail("RECIPE_LIMIT", `The store holds at most ${RECIPE_LIMITS.folders} folders`);
    const depth = (id) => { let count = 0; for (let at = id; at !== null && count <= RECIPE_LIMITS.folders; count++)
        at = folders.find(folder => folder.id === at)?.parentId ?? null; return count; };
    const waiting = [...bundle.folders];
    while (waiting.length) {
        const index = Math.max(0, waiting.findIndex(folder => folder.parentId === null || folderIds.has(folder.parentId)));
        const [folder] = waiting.splice(index, 1);
        const parentId = folder.parentId === null ? target : folderIds.get(folder.parentId) ?? target;
        if (depth(parentId) + 1 > RECIPE_LIMITS.folderDepth)
            fail("RECIPE_LIMIT", `Folders nest at most ${RECIPE_LIMITS.folderDepth} deep; import into a folder higher up`);
        const id = matching(newId("folder"), "folderId", RECIPE_FOLDER_ID_PATTERN);
        if (folders.some(other => other.id === id))
            fail("RECIPE_EXISTS", `Folder ${id} exists`);
        const order = folder.parentId === null ? Math.max(-1, ...folders.filter(other => other.parentId === parentId).map(other => other.order)) + 1 : folder.order;
        folders.push({ id, name: folder.name, parentId, order });
        folderIds.set(folder.id, id);
    }
    // Slugs and ids: a slug this store (or a read_recipe legacy name) answers to gets -2, -3…
    const answered = (name) => store.recipes.some(entry => entry.recipe.slug === name || entry.recipe.legacySlugs.includes(name))
        || Boolean(store.duplicates?.some(entry => entry.recipe.slug === name));
    const planned = new Set();
    const slugs = new Map();
    const ids = new Map();
    const taken = (slug) => slug === RECIPE_COMMON_SLUG || planned.has(slug) || Boolean(context.legacyNames?.has(slug)) || answered(slug);
    for (const { recipe } of bundle.recipes) {
        let slug = recipe.slug;
        if (taken(slug)) {
            const root = slug.slice(0, 56).replace(/-+$/g, "");
            for (let index = 2;; index++)
                if (!taken(`${root}-${index}`)) {
                    slug = `${root}-${index}`;
                    break;
                }
        }
        planned.add(slug);
        slugs.set(recipe.slug, slug);
        if (recipe.slug === RECIPE_COMMON_SLUG)
            note("common-renamed", slug, recipe.slug, `«${recipe.title}» (common of the exporting store) came in as the ordinary recipe ${slug}; this store's common rules stay in force`);
        else if (slug !== recipe.slug)
            note("slug-renamed", slug, recipe.slug, `${recipe.slug} is taken here; it came in as ${slug}`);
        const id = matching(newId("recipe"), "id", RECIPE_ID_PATTERN);
        if (byId(store, id) || [...ids.values()].includes(id))
            fail("RECIPE_EXISTS", `Recipe ${id} exists`);
        ids.set(recipe.id, id);
    }
    const mapSlug = (slug) => slug === RECIPE_COMMON_SLUG ? slug : slugs.get(slug) ?? slug;
    const mapRef = (ref) => { const at = ref.indexOf("#"); return at < 0 ? ref : `${mapSlug(ref.slice(0, at))}${ref.slice(at)}`; };
    const extendsOf = (entry, slug) => {
        const parent = entry.extendsSlug;
        if (parent === null)
            return null;
        const inBundle = parent === RECIPE_COMMON_SLUG ? undefined : bundle.recipes.find(other => other.recipe.slug === parent);
        if (inBundle)
            return ids.get(inBundle.recipe.id);
        const found = store.recipes.find(other => other.recipe.slug === parent)?.recipe;
        if (found) {
            if (parent !== RECIPE_COMMON_SLUG)
                note("extends-store", slug, parent, `${slug} now extends ${parent} of this store (the bundle does not hold its parent)`);
            return found.id;
        }
        note("extends-dropped", slug, parent, `${slug} extended ${parent}, which neither the bundle nor this store holds; it extends nothing now`);
        return null;
    };
    const keep = request.keepStatuses === true;
    const importedSource = (item) => compact({ kind: isAgent(context.author) ? "agent" : "user", date: context.today,
        author: context.author.kind === "system" ? { kind: "user" } : context.author, legacy: item.source.legacy });
    const importedReason = (item) => {
        const quotes = [...new Set([item.source.quote, item.confirmation?.quote].filter((quote) => Boolean(quote?.trim())))];
        if (!quotes.length)
            return item.reason;
        const head = item.reason ? `${item.reason}\n` : "";
        let note = quotes.map(quote => `${RECIPE_IMPORT_QUOTE_LABEL} «${quote}»`).join("\n");
        const room = RECIPE_LIMITS.reason - chars(head);
        if (room < chars(RECIPE_IMPORT_QUOTE_LABEL) + 4)
            return item.reason;
        if (chars(note) > room)
            note = `${Array.from(note).slice(0, room - 2).join("")}…»`;
        return `${head}${note}`;
    };
    const itemOf = (item) => {
        const moved = compact({ ...item, rev: 1, overrides: item.overrides === undefined ? undefined : mapRef(item.overrides), supersedes: item.supersedes.map(mapRef), updatedAt: context.now });
        if (keep)
            return isActive(item) ? moved : compact({ ...moved, needsReview: undefined });
        const unvouched = compact({ ...moved, source: importedSource(item), reason: importedReason(item), confirmedVia: undefined, confirmation: undefined });
        return isActive(item) ? compact({ ...unvouched, status: "draft", needsReview: true }) : compact({ ...unvouched, needsReview: undefined });
    };
    const legacyClaimed = new Set();
    let created = bundle.recipes.map(entry => {
        const source = entry.recipe;
        const slug = slugs.get(source.slug);
        const kept = keep ? source.legacySlugs.filter(name => !answered(name) && !planned.has(name) && !legacyClaimed.has(name)) : [];
        for (const name of kept)
            legacyClaimed.add(name);
        const dropped = source.legacySlugs.filter(name => !kept.includes(name));
        if (dropped.length)
            note("legacy-dropped", slug, dropped.join(", "), `${slug} no longer answers read_recipe for ${dropped.join(", ")} (${keep ? "another recipe here does" : "an import keeps read_recipe names only with the user's keeping statuses"})`);
        if (kept.length)
            note("legacy-kept", slug, kept.join(", "), `${slug} answers read_recipe for ${kept.join(", ")}`);
        const auto = (source.autoLegacySlugs ?? []).filter(name => kept.includes(name));
        const agentNames = (source.agentLegacySlugs ?? []).filter(name => kept.includes(name));
        if (entry.history?.length)
            note("history-in-file", slug, String(entry.history.length), `The bundle's history of ${source.slug} (${entry.history.length} entries) stays in the file; ${slug} starts its own history at r1`);
        return { ...source, id: ids.get(source.id), slug, folderId: source.folderId !== null && folderIds.has(source.folderId) ? folderIds.get(source.folderId) : target,
            extends: extendsOf(entry, slug), legacySlugs: kept, autoLegacySlugs: auto.length ? auto : undefined, agentLegacySlugs: agentNames.length ? agentNames : undefined,
            items: source.items.map(itemOf), revision: 1, createdAt: context.now, updatedAt: context.now };
    }).map(recipe => compact(recipe));
    // Parents first, so an override dropped in a parent is what its children inherit.
    const createdIds = new Set(created.map(recipe => recipe.id));
    const ordered = [];
    const rest = [...created];
    while (rest.length) {
        const index = Math.max(0, rest.findIndex(recipe => recipe.extends === null || !createdIds.has(recipe.extends) || ordered.some(done => done.id === recipe.extends)));
        ordered.push(...rest.splice(index, 1));
    }
    let pending = { ...store, folders: { ...store.folders, folders }, recipes: [...store.recipes, ...created.map(recipe => ({ recipe, fileRevision: "absent" }))] };
    const stageTitle = (id) => bundle.recipes.flatMap(entry => entry.recipe.stages).find(stage => stage.id === id)?.title ?? RECIPE_DEFAULT_STAGES.find(stage => stage.id === id)?.title ?? id;
    for (const draft of ordered) {
        let recipe = pending.recipes.find(entry => entry.recipe.id === draft.id).recipe;
        try {
            extendsChain(pending, recipe);
        }
        catch (error) {
            if (error instanceof RecipeError)
                fail(error.code, `${recipe.slug}: ${error.message}`);
            throw error;
        }
        const inherited = inheritedItems(pending, recipe);
        const items = recipe.items.map(item => {
            if (item.overrides === undefined)
                return item;
            const [slug, key] = item.overrides.split("#");
            const parent = inherited.get(key);
            if (parent && parent.from === slug)
                return item;
            note("override-dropped", recipe.slug, item.id, `${recipe.slug}: item ${item.id} overrode ${item.overrides}, which ${recipe.slug} does not inherit here; it is an own item now`);
            return compact({ ...item, overrides: undefined });
        });
        const known = knownStages(pending, recipe);
        const missing = [...new Set(items.map(item => item.stage).filter(stage => !known.has(stage)))];
        const stages = [...recipe.stages, ...missing.map((id, index) => ({ id, title: stageTitle(id), order: Math.max(-1, ...recipe.stages.map(stage => stage.order)) + 1 + index }))];
        if (missing.length)
            note("stage-added", recipe.slug, missing.join(", "), `${recipe.slug} got the stages ${missing.join(", ")} its items use (its parent here lacks them)`);
        if (stages.length > RECIPE_LIMITS.stages)
            fail("RECIPE_LIMIT", `${recipe.slug} would have more than ${RECIPE_LIMITS.stages} stages`);
        recipe = { ...recipe, items, stages };
        assertRecipeWritable(recipe, `${recipe.slug} would exceed 1 MiB`);
        pending = withRecipe(pending, recipe);
    }
    created = created.map(recipe => pending.recipes.find(entry => entry.recipe.id === recipe.id).recipe);
    for (const recipe of created) {
        // The user's confirmed rules of this store in force where the new recipe replaces them: a note for the user's preview,
        // the quote rule for an agent (the backstop of every agent write).
        const bare = { ...recipe, items: [] };
        const was = confirmedInForce(withRecipe(pending, bare), bare, null) ?? new Map();
        const is = confirmedInForce(pending, recipe, null) ?? new Map();
        for (const [key, rule] of was) {
            const now = is.get(key);
            if (createdIds.has(rule.origin) || (now && now.content === rule.content && now.origin === rule.origin))
                continue;
            note("replaces-confirmed", recipe.slug, `${rule.from}#${rule.itemId}`, `${recipe.slug} replaces the user's confirmed rule ${rule.itemId} of ${rule.from} with its own item ${key}`);
        }
        assertConfirmedInForceKept(store, pending, recipe, null, context, () => request.quote);
    }
    const results = created.map((recipe) => {
        const source = bundle.recipes.find(entry => ids.get(entry.recipe.id) === recipe.id).recipe;
        const { items: _items, ...meta } = recipe;
        void _items;
        return { recipe, fromSlug: source.slug, history: historyEntry(1, context, request.quote, [
                { op: "recipe-import", after: compact({ ...meta, from: compact({ slug: source.slug, revision: source.revision, exportedAt: bundle.exportedAt || undefined }), keepStatuses: keep || undefined }) },
                ...recipe.items.map(item => ({ op: "create", itemId: item.id, before: null, after: item }))
            ]) };
    });
    const active = created.flatMap(recipe => recipe.items.filter(isActive));
    return { folders: bundle.folders.length ? compact({ version: 1, revision: store.folders.revision + 1, confirmPolicy: store.folders.confirmPolicy, folders }) : null,
        created: results, notes, counts: { recipes: created.length, items: active.length, toReview: active.filter(item => item.needsReview).length,
            confirmed: active.filter(item => item.status === "confirmed").length } };
}
export const RECIPE_MARKDOWN_LABELS = {
    types: { step: "Step", check: "Check", propose: "Propose", gate: "Gate", default: "Default", ban: "Ban", asset: "Asset" },
    statuses: { confirmed: "confirmed", draft: "draft", superseded: "superseded", retired: "retired" },
    linkKinds: { "mcp-tool": "MCP tool", "motion-template": "motion template", "caption-preset": "caption preset", sound: "sound", "scene-layout": "scene layout",
        "voice-preset": "voice preset", recipe: "recipe", memory: "memory", external: "external" },
    confirmedByQuote: "confirmed by quote", needsReview: "needs review", from: "from", why: "Why", params: "Params", check: "Check", evidence: "evidence",
    links: "Links", needsTool: "needs a Sclyp tool", folder: "Folder", inherits: "Inherits", archived: "archived", user: "user", agent: "agent", noItems: "(no rules)",
};
const oneLine = (value) => value.replace(/\s*\n\s*/g, " ");
export function renderRecipeMarkdown(store, recipes, options = {}) {
    const labels = options.labels ?? RECIPE_MARKDOWN_LABELS;
    const stageHeading = (stage, id) => {
        if (!stage)
            return id;
        const standard = RECIPE_DEFAULT_STAGES.find(entry => entry.id === stage.id)?.title;
        return stage.title === standard && labels.stages?.[stage.id] ? labels.stages[stage.id] : stage.title;
    };
    const blocks = recipes.map(recipe => {
        let effective = null;
        try {
            effective = effectiveRecipe(store, recipe);
        }
        catch { /* a chain that does not resolve: the recipe's own rules */ }
        const stages = effective?.stages ?? [...recipe.stages].sort((a, b) => a.order - b.order);
        const stageIndex = (id) => { const index = stages.findIndex(stage => stage.id === id); return index < 0 ? stages.length : index; };
        const items = effective ? effective.active.filter(item => options.inherit !== false || item.from === recipe.slug)
            : recipe.items.filter(isActive).map(item => ({ ...item, from: recipe.slug })).sort((a, b) => stageIndex(a.stage) - stageIndex(b.stage) || a.order - b.order);
        const facts = [`\`${recipe.slug}\` · r${recipe.revision}`];
        const folder = folderPath(store, recipe.folderId);
        if (folder)
            facts.push(`${labels.folder}: ${folder}`);
        if (effective && effective.chain.length > 1)
            facts.push(`${labels.inherits}: ${effective.chain.slice(0, -1).map(link => link.slug).join(" → ")}`);
        if (recipe.archived)
            facts.push(labels.archived);
        const lines = [`# ${recipe.title}`, "", facts.join(" · ")];
        if (recipe.description)
            lines.push("", recipe.description);
        let stage = null;
        let section;
        for (const item of items) {
            if (item.stage !== stage) {
                stage = item.stage;
                section = undefined;
                lines.push("", `## ${stageHeading(stages.find(entry => entry.id === stage), stage)}`);
            }
            if (item.section !== section) {
                section = item.section;
                if (section)
                    lines.push("", `### ${section}`);
            }
            const head = [`**${labels.types[item.type]}**`, item.status === "confirmed" && item.confirmedVia === "agent-quote" ? labels.confirmedByQuote : labels.statuses[item.status]];
            if (item.needsReview)
                head.push(labels.needsReview);
            if (item.from !== recipe.slug)
                head.push(`${labels.from} ${item.from}`);
            head.push(`\`${item.id}\``);
            const [first, ...more] = item.text.split("\n");
            lines.push("", `- ${head.join(" · ")} — ${first}`, ...more.map(line => `  ${line}`));
            if (item.reason)
                lines.push(`  - ${labels.why}: ${oneLine(item.reason)}`);
            if (item.params && Object.keys(item.params).length)
                lines.push(`  - ${labels.params}: ${readableParamKeys(item.params).map(key => `${key} = ${String(item.params[key])}`).join(", ")}`);
            if (item.check)
                lines.push(`  - ${labels.check}: ${oneLine(item.check.text)}${item.check.evidence.length ? ` (${labels.evidence}: ${item.check.evidence.join(", ")})` : ""}`);
            if (item.links.length)
                lines.push(`  - ${labels.links}: ${item.links.map(link => `${labels.linkKinds[link.kind]} \`${link.ref}\`${link.note ? ` (${oneLine(link.note)})` : ""}${link.kind === "external" ? ` — ${labels.needsTool}` : ""}`).join("; ")}`);
            const who = item.source.kind === "user" ? labels.user : `${labels.agent}${item.source.author.kind === "agent" ? ` ${item.source.author.label ?? item.source.author.client}` : ""}`;
            lines.push(`  - ${[who, item.source.date, item.source.video, item.source.quote ? `«${oneLine(item.source.quote)}»` : undefined].filter(Boolean).join(" · ")}`);
        }
        if (!items.length)
            lines.push("", labels.noItems);
        return lines.join("\n");
    });
    return `${blocks.join("\n\n---\n\n")}\n`;
}
/** recipe_export's answer: the bundle (`json`, the default) or the Markdown text, at most 1 MiB inline (MCP never writes files). */
export function recipeExportResult(store, params, exportedAt, histories) {
    const selection = recipeExportSelection(store, params);
    const tooBig = () => fail("RECIPE_LIMIT", `The export is over 1 MiB, more than recipe_export answers inline; export fewer recipes${params.history ? " or leave out history" : ""}, or ask the user to use Export in Sclyp Recipes`);
    if (params.format === "markdown") {
        const markdown = renderRecipeMarkdown(store, selection.recipes, { inherit: params.inherit });
        if (utf8Length(markdown) > RECIPE_BUNDLE_INLINE_BYTES)
            tooBig();
        return { format: "markdown", name: selection.name, recipes: selection.recipes.map(recipe => recipe.slug), text: markdown };
    }
    const bundle = buildRecipeBundle(store, selection, exportedAt, histories);
    if (utf8Length(serializeRecipeBundle(bundle)) > RECIPE_BUNDLE_INLINE_BYTES)
        tooBig();
    return { format: "json", name: selection.name, recipes: selection.recipes.map(recipe => recipe.slug), bundle: JSON.parse(serializeRecipeBundle(bundle)) };
}
