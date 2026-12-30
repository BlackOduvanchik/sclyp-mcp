export const ANALYTICS_VARIANT_MAX = 64 + " · ".length + 64;
const validDay = day => {
  const value = Date.parse(day + "T00:00:00Z");
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === day;
};
const validZone = zone => {
  if (typeof zone !== "string" || zone.length > 96 || !/^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+){0,3}$/.test(zone)) return false;
  try { return !!new Intl.DateTimeFormat("en", { timeZone: zone }); }
  catch { return false; }
};
const validText = (value, limit) => typeof value === "string" &&
  (!limit || (value.length <= limit * 2 && [...value].length <= limit)) &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\p{Cs}]/u.test(value);

export const ANALYTICS_TITLE_MAX = 120;
const validTitle = value => validText(value) && !/[\p{Cc}\u2028-\u202e\u2066-\u2069]/u.test(value) && [...value.trim()].length <= ANALYTICS_TITLE_MAX;

export function analyticsArgs(properties, args) {
  for (const [key, value] of Object.entries(args)) {
    const field = properties[key];
    if (field.type === "integer" && (value < field.minimum || value > field.maximum)) return "invalid " + key;
    if (key === "title") {
      const title = value.trim();
      if (value !== "" && (!title || !validTitle(value)))
        return "use a one-line title of 1 to " + ANALYTICS_TITLE_MAX + " characters, or an empty string to restore the original";
      continue;
    }
    if (field.type === "string" && (!value.trim() || (field.pattern && !new RegExp(field.pattern).test(value)) ||
        !validText(value, field.maxLength))) return "invalid " + key;
  }
  if (args.requestId !== undefined && args.targetId !== undefined) return "choose requestId or targetId";
  if (args.publishedOn !== undefined && (!validDay(args.publishedOn) || args.videoId !== undefined))
    return "choose a single calendar date without a videoId";
  if (args.growthInterval !== undefined) {
    const i = args.growthInterval;
    if (!i || typeof i !== "object" || Array.isArray(i) ||
        Object.keys(i).some(k => !["day", "slot", "ascending", "search"].includes(k)) ||
        !Number.isInteger(i.day) || i.day < 0 || i.day > 6 || !Number.isInteger(i.slot) || i.slot < 0 || i.slot > 11 ||
        (i.search !== undefined && !validText(i.search, 160)) || (i.ascending !== undefined && typeof i.ascending !== "boolean") ||
        args.publishedOn !== undefined || args.videoId !== undefined || args.sort !== undefined ||
        (args.heatmap && args.heatmap !== "growth")) return "choose a growth weekday and two-hour slot without videoId, publishedOn or sort";
  }
  if (properties.all && properties.videoId) {
    if (args.videoId === undefined) {
      if ((args.all === true) === (args.targetId !== undefined) || args.postId !== undefined ||
          ["periodDays", "from", "to", "timeZone"].some(field => args[field] !== undefined))
        return "choose targetId or all:true for a channel refresh, or use videoId to request retention";
    } else if (args.all === true) return "select a single video, without all";
  }
  if (args.recipeId === undefined && (args.recipeRevision !== undefined || args.effectiveHash !== undefined))
    return "include recipeId when filtering by recipeRevision or effectiveHash";
  if (args.weekdays !== undefined) {
    const days = args.weekdays;
    if (!days.length || days.length > 7 || days.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
        new Set(days).size !== days.length) return "choose distinct weekdays from 0 (Monday) to 6 (Sunday)";
  }
  if (args.from !== undefined || args.to !== undefined) {
    if (args.periodDays !== undefined || !validDay(args.from) || !validDay(args.to) ||
        args.to < args.from || Date.parse(args.to) - Date.parse(args.from) >= 90 * 86_400_000)
      return "supply either periodDays or a complete inclusive date range of 1 to 90 days";
  }
  if (args.timeZone !== undefined && !validZone(args.timeZone)) return "use an IANA timeZone";
}

function check(valid) {
  if (!valid) throw new Error("Unexpected analytics result");
}
const read = valid => value => { check(valid(value)); return value; };
const optional = field => value => value == null ? value : field(value);
const nullable = field => value => value === null ? null : field(value);
const list = (field, limit) => value => {
  check(Array.isArray(value) && value.length <= limit);
  return value.map(item => field(item));
};
const object = fields => value => {
  check(value && typeof value === "object" && !Array.isArray(value));
  const result = {};
  for (const [key, field] of Object.entries(fields)) {
    const item = field(value[key]);
    if (item !== undefined) result[key] = item;
  }
  return result;
};
const oneOf = (...values) => read(value => values.includes(value));
const text = limit => read(value => validText(value, limit));
const matching = pattern => read(value => typeof value === "string" && pattern.test(value));
const key = matching(/^[a-zA-Z0-9._:-]{1,120}$/);
const recipeId = matching(/^r-[a-z0-9]{1,40}$/);
const effectiveHash = matching(/^[a-f0-9]{64}$/);
const variant = text(ANALYTICS_VARIANT_MAX);
const slug = matching(/^[a-zA-Z0-9_-]{1,64}$/);
const flag = read(value => typeof value === "boolean");
const count = read(value => Number.isSafeInteger(value) && value >= 0);
const quantity = nullable(count);
const delta = nullable(read(Number.isSafeInteger));
const positive = read(value => Number.isFinite(value) && value >= 0);
const rate = read(value => Number.isFinite(value) && value >= 0 && value <= 1);
const day = read(value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && validDay(value));
const instant = read(value => typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)));

const totals = object({
  views: quantity, netFollowers: delta, followers: quantity, posts: count, videos: count,
  followersGained: optional(count), followersLost: optional(count),
  viral: count, rated: count, medianLift: optional(positive), completion: nullable(rate), completionPosts: count, measured: count,
});
const trend = list(object({
  date: day, views: quantity, netFollowers: delta, posts: count, viral: count,
  releaseViews: optional(count), releaseViewsPosts: optional(count),
  releaseViewsExpected: optional(count), releaseViewsIncomplete: optional(count),
  followersGained: optional(count), followersLost: optional(count), followers: optional(count),
  medianLift: optional(positive), measured: optional(count), expected: optional(count), rated: optional(count),
  followerSources: optional(count), accountsMeasured: optional(count), accountsExpected: optional(count), completion: optional(rate),
  likes: optional(count), shares: optional(count), saves: optional(count),
  likesPosts: optional(count), sharesPosts: optional(count), savesPosts: optional(count),
}), 90);
const collection = object({
  source: optional(oneOf("background", "ui", "mcp")),
  phase: oneOf("idle", "queued", "waiting", "running", "saved", "partial", "failed", "refused"),
  queuedAt: optional(instant), startedAt: optional(instant), finishedAt: optional(instant),
  lastAttempt: optional(instant), lastSuccess: optional(instant), measuredAt: optional(instant), ageSeconds: optional(count),
  reason: optional(slug), retryAt: optional(instant), backgroundAfter: optional(instant), backgroundReason: optional(slug),
  quotaResetAt: optional(instant), quota: optional(slug),
});
const collectionState = { refreshing: optional(flag), collection: optional(collection) };
const identity = {
  handle: optional(matching(/^@[\p{L}\p{N}_.·-]{1,32}$/u)),
  labelSource: optional(oneOf("alias", "handle", "profile", "local")),
};
const channel = object({
  ...identity, ...collectionState,
  trend: optional(trend),
  targetId: key, provider: slug, label: text(512),
  status: oneOf("ready", "pending", "permission", "refreshDenied", "error", "limited", "offline", "disabled"),
  updatedAt: nullable(instant), since: nullable(instant), totals,
  cloud: optional(flag), cloudAvailable: optional(flag), historyLimited: optional(flag),
  manualRefresh: optional(flag), basicStats: optional(flag), channelViews: optional(count),
  refreshAfter: optional(instant),
  periodReport: optional(object({
    state: oneOf("loading", "ready", "limited", "permission", "offline", "error"),
    videoState: optional(oneOf("loading", "partial", "continuationLimit", "dailyLimit", "limited", "permission", "offline", "error")),
    videoPartial: optional(flag),
    updatedAt: optional(instant), through: optional(day), retryAt: optional(instant),
  })),
  providerHours: optional(object({ endTime: instant, values: list(quantity, 24) })),
});
const series = list(quantity, 90);
const earlyValues = { gain: optional(count), perHour: optional(positive), ratio: optional(positive), samples: count, signal: flag };
const earlyGrowth = object({
  ...earlyValues, reason: slug, confidence: oneOf("none", "limited", "established"),
  ageSeconds: optional(count), observedAt: optional(instant), views: optional(count), median: optional(positive),
  q1: optional(positive), q3: optional(positive), firstSignalAt: optional(instant),
  points: optional(list(object({ ...earlyValues, windowHours: optional(count), ageSeconds: count, observedAt: instant, views: count }), 1024)),
});
const post = object({
  earlyGrowth: optional(earlyGrowth),
  postId: key, versionId: key, targetId: key, provider: slug, mode: slug, status: slug,
  publishedAt: nullable(instant), updatedAt: nullable(instant), source: oneOf("delivery", "import", "manual"),
  views: quantity, lifetimeViews: quantity, first72h: quantity, likes: quantity, comments: quantity,
  first24h: optional(quantity), first7d: optional(quantity), first28d: optional(quantity),
  shares: quantity, saves: quantity, follows: quantity, completion: nullable(rate), skipRate: nullable(rate),
  averageWatchMs: quantity, lift: nullable(positive), baseline: nullable(positive), sampleSize: count,
  viral: flag, series, retention: optional(list(positive, 1000)),
});
const version = object({
  speechStartUs: optional(count), textStartUs: optional(count), firstMusicUs: optional(count),
  hasMusic: optional(flag), hasZoom: optional(flag), hasBlur: optional(flag), hasMotion: optional(flag),
  hasTransition: optional(flag), appliedTechniques: optional(list(matching(/^[a-z0-9][a-z0-9._-]{0,63}$/), 40)),
  earlySpeech: optional(flag), earlyCut: optional(flag), shortOpeningText: optional(flag),
  versionId: key, recipeId: optional(recipeId), recipeName: optional(text(120)), recipeRevision: optional(count),
  effectiveHash: optional(effectiveHash), variants: list(variant, 128),
  durationMs: optional(count), cutCount: optional(count), hasEvidence: flag,
});
const note = object({ text: text(1000), createdAt: instant, author: oneOf("user", "agent") });
const customTitle = optional(read(value => validTitle(value) && value.trim() !== ""));
const video = object({
  videoId: key, revision: count, title: text(1024), customTitle, publishedAt: nullable(instant),
  views: quantity, lift: nullable(positive), viral: flag,
  versions: list(version, 1000), posts: list(post, 1000), notes: list(note, 100), series,
});
const recipe = object({
  recipeId, recipeName: optional(text(120)), revision: count, effectiveHash: optional(effectiveHash), variant: optional(variant),
  videos: count, rated: count, viral: count, medianLift: nullable(positive), examples: list(key, 50),
});
const period = { asOf: instant, from: instant, to: instant, timeZone: read(validZone), partial: flag };
const comparisonSide = object({ videos: count, medianLift: positive, example: key });
const weekday = read(v => Number.isInteger(v) && v >= 0 && v < 7);
const twoHours = read(v => Number.isInteger(v) && v >= 0 && v < 12);
const postingTime = object({
  targetId: key, provider: slug, format: slug, weekday, slot: twoHours, windowHours: count, sampleSize: count,
  eligible: count, medianRatio: optional(positive), q1: optional(positive), q3: optional(positive),
  verdict: oneOf("strong", "weak", "typical", "insufficient"), examples: list(key, 3),
});
const summary = {
  postingTimes: optional(list(postingTime, 100000)),
  placements: optional(object({ published: count, inbox: count, pending: count, attention: count })),
  comparisons: optional(list(object({ targetId: key, mode: slug,
    feature: oneOf("earlySpeech", "earlyCut", "shortVideo", "shortOpeningText", "earlyText", "music", "zoom", "blur", "motion", "transition"),
    matched: comparisonSide, others: comparisonSide }), 8)),
  ...period, previousPartial: optional(flag), separateYouTube: flag, current: totals, previous: totals, channels: list(channel, 1000),
  trend,
  cells: list(object({ day: read(v => Number.isInteger(v) && v >= 0 && v <= 6),
    slot: read(v => Number.isInteger(v) && v >= 0 && v <= 11), value: nullable(read(Number.isFinite)), samples: count,
    videoCount: optional(count), examples: optional(list(object({ videoId: key, value: positive }), 3)) }), 7 * 12),
  total: count, nextOffset: nullable(count),
};

function scopedReport({ provider, targetId }, report) {
  if (provider || targetId) {
    report.channels = report.channels.filter(c =>
      (!provider || c.provider === provider) && (!targetId || c.targetId === targetId));
    if (report.postingTimes) report.postingTimes = report.postingTimes.filter(r =>
      report.channels.some(c => r.targetId === c.targetId && r.provider === c.provider));
    if (report.comparisons) {
      const selected = new Set(report.channels.map(c => c.targetId));
      report.comparisons = report.comparisons.filter(row => selected.has(row.targetId));
    }
  }
  return report;
}

export function compactOverview({ heatmap, metricWindow = "period" }, report) {
  const { trend, comparisons, nextOffset, channels, cells, postingTimes, ...totals } = report;
  const highlights = postingTimes && ["strong", "weak"].flatMap(verdict => postingTimes.filter(r => r.verdict === verdict)
    .sort((a, b) => (verdict === "strong" ? -1 : 1) * (a.medianRatio - b.medianRatio)).slice(0, 3));
  return {
    detail: "compact", metricWindow, ...totals, ...(highlights?.length && { postingTimes: highlights }),
    channels: channels.map(({ trend, providerHours, ...channel }) =>
      heatmap === "audience" && providerHours ? { ...channel, providerHours } : channel),
    ...(heatmap && { heatmap, cells }),
  };
}

const evidenceText = limit => read(value => validText(value, limit) && value.trim() &&
  !/[\\\p{Cc}\u202e]|:\/|file:|(?:^|\s)[/~]\S/iu.test(value));
const phrase = object({ startUs: count, endUs: count, text: evidenceText(320) });
const technique = object({
  itemId: matching(/^[a-z0-9][a-z0-9._-]{0,63}$/), group: optional(evidenceText(64)), variant: optional(evidenceText(64)),
  state: oneOf("planned", "applied"), startUs: count, endUs: count,
});
const edit = object({
  motionClips: count, templateIds: list(matching(/^[a-zA-Z0-9_-]{1,80}$/), 12),
  zoomClips: count, blurClips: count, transitionClips: count, captionClips: count, titleClips: count,
  firstTextSize: optional(count), firstTextWeight: optional(count),
  audio: optional(object({ clips: count, firstClipUs: optional(count), voiceClips: count, loopedClips: count, automatedClips: count,
    music: optional(list(object({ assetId: key, startUs: count, source: oneOf("duckMusic", "manual") }), 12)),
    effectClips: optional(count) })),
});
const evidence = object({
  version: oneOf(1), documentId: key, revision: count, sequenceId: key, momentId: optional(key), durationUs: count,
  recipe: optional(object({ id: recipeId, revision: count, effectiveHash, name: optional(evidenceText(120)),
    settings: optional(object({ videoFormat: optional(oneOf("auto", "talking-head", "longform", "tutorial", "process", "atmosphere", "highlights")),
      sourcePreparation: optional(oneOf("auto", "clean", "full")), maxConsecutive: optional(count), minAccentGapUs: optional(count),
      sfxIntroUs: optional(count), quietTailUs: optional(count), minSfxGapUs: optional(count) })) })),
  techniques: list(technique, 40), cutsUs: list(count, 64), cutCount: count,
  captions: list(phrase, 24), speech: list(phrase, 64), edit: optional(edit), truncated: flag,
});
function videoEvidence(params, value, frame) {
  const result = object({ versionId: key, evidence: optional(evidence) })(value);
  check(result.versionId === params.versionId);
  const snapshot = result.evidence;
  check(snapshot || params.atMs !== undefined);
  if (snapshot) {
    const openingEnd = Math.min(snapshot.durationUs, 8_000_000);
    if (snapshot.edit) {
      const { motionClips, templateIds, firstTextSize, firstTextWeight, audio } = snapshot.edit;
      check(templateIds.length <= motionClips &&
        (firstTextSize === undefined || (firstTextSize >= 1 && firstTextSize <= 320)) &&
        (firstTextWeight === undefined || (firstTextWeight >= 1 && firstTextWeight <= 1000)));
      if (audio) check((audio.clips ? audio.firstClipUs < snapshot.durationUs : audio.firstClipUs === undefined) &&
        [audio.voiceClips, audio.loopedClips, audio.automatedClips, audio.effectClips ?? 0, audio.music?.length ?? 0].every(n => n <= audio.clips) &&
        (!audio.music || audio.music.every(m => m.startUs < snapshot.durationUs)));
    }
    check(Buffer.byteLength(JSON.stringify(snapshot)) <= 16_384 && snapshot.durationUs > 0 &&
      (snapshot.recipe || !snapshot.techniques.length) && snapshot.cutCount >= snapshot.cutsUs.length &&
      snapshot.cutsUs.every((at, index, cuts) => at > (cuts[index - 1] ?? 0) && at < openingEnd));
    for (const { startUs, endUs } of [...snapshot.speech, ...snapshot.captions])
      check(startUs < endUs && endUs <= openingEnd);
    for (const { startUs, endUs } of snapshot.techniques)
      check(startUs < endUs && endUs <= snapshot.durationUs);
  }
  if (params.atMs !== undefined) {
    check(!snapshot || params.atMs * 1000 < snapshot.durationUs);
    result.frame = frame(value.frame, 768 * 1024);
  }
  return result;
}

const missingCode = oneOf("notProvided", "notRecorded", "noAccess", "notPublished", "notCollected", "unsupported",
  "tooEarly", "missedSample", "incompletePeriod", "notComputed", "visibilityUnknown", "notPublic");
const reason = value => {
  if (typeof value === "string") return missingCode(value);
  check(value && typeof value === "object" && !Array.isArray(value));
  return Object.fromEntries(Object.entries(value).map(([why, positions]) =>
    [missingCode(why), list(count, 12000)(positions)]));
};
const missing = object(Object.fromEntries(["handle", "updatedAt", "publishedAt", "views", "likes", "comments", "follows",
  "durationMs", "url", "medianViews", "viewsVsMedian"].map(k => [k, optional(reason)])));
const channelKey = matching(/^c[0-9]{1,5}$/);
const compactChannel = object({
  key: channelKey, targetId: key, provider: slug, label: text(512), status: slug, updatedAt: nullable(instant),
  ...identity, ...collectionState, medianViews: optional(positive), measuredPosts: optional(count), missing,
});
const compactPost = object({
  mode: optional(slug), earlyGrowth: optional(earlyGrowth),
  channel: channelKey, versionId: key, postId: key, status: optional(slug), publishedAt: nullable(instant),
  views: quantity, likes: quantity, comments: quantity, follows: quantity, durationMs: quantity,
  viewsVsMedian: optional(positive), url: nullable(text(160)),
});
function publicPost(p, provider) {
  if (p.url == null) return;
  check((p.status ?? "published") === "published" && !["unlisted", "private", "draft", "trial", "trialManual", "trialAutomatic", "hidden"].includes(p.mode) &&
    (p.mode !== "inbox" || provider === "tiktok"));
  check((provider === "youtube" && /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(p.url)) ||
    (provider === "tiktok" && /^https:\/\/www\.tiktok\.com\/@[\w.]{1,32}\/video\/[1-9][0-9]{0,19}$/.test(p.url)));
}
function compactPage(params, value) {
  const page = object({
    ...period, detail: oneOf("compact"), metricWindow: oneOf("period", "first72h", "lifetime"),
    sort: oneOf("newest", "views", "lift", "lowest", "early"), total: count, nextOffset: nullable(count),
    channels: list(compactChannel, 1000),
    videos: list(object({ videoId: key, revision: count, title: text(1024), customTitle, posts: list(compactPost, 1000) }), params.limit ?? 10),
  })(value);
  check(page.metricWindow === (params.metricWindow ?? "period") && page.sort === (params.sort ?? "newest"));
  const byKey = new Map(page.channels.map(c => [c.key, c]));
  check(byKey.size === page.channels.length);
  const used = new Set();
  for (const v of page.videos) {
    check(!params.videoId || v.videoId === params.videoId);
    for (const p of v.posts) {
      const c = byKey.get(p.channel);
      check(c && (!params.targetId || c.targetId === params.targetId) && (!params.provider || c.provider === params.provider));
      publicPost(p, c.provider);
      used.add(c.key);
      for (const key of ["publishedAt", "views", "likes", "comments", "follows", "durationMs", "url", "viewsVsMedian"])
        if (p[key] == null) check(c.missing[key]);
    }
  }
  check(used.size === byKey.size);
  return page;
}
const curve = object({
  from: day, to: day, updatedAt: instant, watchRatios: list(positive, 256),
  elapsedRatios: optional(list(rate, 256)), positionsMissing: optional(oneOf("notRecorded")),
});
const outcome = oneOf("ready", "notRequested", "unknown", "noRows", "allNull", "rejected", "notFound",
  "noAccess", "quota", "unavailable", "invalidResponse", "error");
const retentionFields = { status: outcome, daysStatus: outcome, checkedAt: optional(instant) };
const retentionCheck = object({ ...retentionFields, from: optional(day), to: optional(day) });
function checkCurve(r) {
  check(r.from <= r.to && r.watchRatios.length > 0);
  check(r.elapsedRatios ? !r.positionsMissing && r.elapsedRatios.length === r.watchRatios.length &&
    r.elapsedRatios.every((x, i, xs) => !i || x > xs[i - 1]) : !!r.positionsMissing);
}
const requestId = matching(/^[a-f0-9]{32}$/);
const refreshItem = object({ targetId: key, postId: optional(key), ...collectionState,
  queuedAt: optional(instant), startedAt: optional(instant), finishedAt: optional(instant),
  status: oneOf("queued", "running", "saved", "refused"),
  reason: optional(oneOf("busy", "queueFull", "unsupported", "permission", "cooldown", "cancelled", "error",
    "storage", "offline", "limited", "notFound", "partial", "fresh", "noViews", "rejected", "noAccess",
    "quota", "unavailable", "invalidResponse")),
  retryAt: optional(instant),
  retention: optional(object({ ...retentionFields, from: day, to: day, curve: optional(curve) })),
});
function refreshReply(params, value) {
  const result = object({ requestId, queuedAt: optional(instant), done: flag, results: list(refreshItem, 1024) })(value);
  check(!params.requestId || params.requestId === result.requestId);
  check(result.results.length && (params.all || params.requestId || result.results.length === 1));
  check(result.done === result.results.every(row => row.status === "saved" || row.status === "refused"));
  for (const row of result.results) {
    check(!params.targetId || params.targetId === row.targetId);
    check(!params.postId || params.postId === row.postId);
    check(params.requestId || !!row.postId === !!params.videoId);
    check((row.status === "refused") === !!row.reason);
    if (row.retention) {
      const r = row.retention;
      check(row.postId && r.from <= r.to && (row.status === "saved" || row.status === "refused"));
      if (r.curve) {
        check(r.from === r.curve.from && r.to === r.curve.to);
        checkCurve(r.curve);
      }
    }
  }
  return result;
}
function placementDetails(raw, p) {
  const extra = object({ ...identity, channelLabel: optional(text(512)), publicUrl: optional(text(160)), urlMissing: optional(missingCode), durationMs: optional(count),
    durationMissing: optional(missingCode), retentionCheck: optional(retentionCheck), latestRetention: optional(curve), retentionMissing: optional(missingCode) })(raw);
  if (extra.publicUrl != null) p.url = extra.publicUrl;
  delete extra.publicUrl;
  Object.assign(p, extra);
  publicPost(p, p.provider);
  const r = p.latestRetention;
  if (r || p.retentionCheck) check(p.provider === "youtube" && p.status === "published");
  if (r) checkCurve(r);
}

function postLink(params, value) {
  const r = object({ postId: key, targetId: key, provider: oneOf("youtube", "instagram", "tiktok", "x"), mode: slug, status: slug,
    access: oneOf("public", "owner", "openOnly", "unavailable"), url: optional(text(160)),
    signIn: optional(oneOf("notRequired", "mayBeRequired")),
    reason: optional(oneOf("trial", "visibilityUnknown", "missingFromLatestRead", "waitingInProviderApp", "addressNotProvided",
      "notPublished", "addressUnknown", "channelAccessRequired", "providerLimited", "providerUnavailable")),
    action: optional(oneOf("refreshAnalytics", "openProviderApp", "checkPublicationStatus", "reconnectChannel", "retryLater")),
  })(value);
  check(r.postId === params.postId);
  if (r.access === "public" || r.access === "owner") {
    check(r.status === "published" && r.url && !/[\r\n]/.test(r.url));
    if (r.access === "public") {
      check(r.signIn === "notRequired" && !r.reason);
      publicPost(r, r.provider);
    } else {
      check(r.signIn === "mayBeRequired" && !!r.reason);
      const paths = {
        instagram: /^https:\/\/www\.instagram\.com\/(p|reel|reels|tv)\/[\w-]{1,64}\/$/,
        youtube: /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/,
        tiktok: /^https:\/\/www\.tiktok\.com\/@[\w.]{1,32}\/video\/[1-9][0-9]{0,19}$/,
        x: /^https:\/\/x\.com\/i\/status\/[1-9][0-9]{0,19}$/,
      };
      check(paths[r.provider].test(r.url));
    }
  } else check(r.url === undefined && r.signIn === undefined && r.reason && r.action);
  return r;
}

function growthPage(params, value) {
  const result = object({ ...period, detail: oneOf("growth"), day: weekday, slot: twoHours, total: count, nextOffset: nullable(count),
    items: list(object({ videoId: key, title: text(1024), value: positive,
      accounts: list(object({ targetId: key, provider: slug, label: text(512), ...identity }), 1000) }), params.limit ?? 10) })(value);
  check(result.day === params.growthInterval.day && result.slot === params.growthInterval.slot);
  const next = (params.offset ?? 0) + result.items.length;
  check(result.nextOffset === (next < result.total ? next : null));
  for (const item of result.items) {
    check(item.value > 0 && item.accounts.length);
    for (const account of item.accounts) check((!params.targetId || params.targetId === account.targetId) &&
      (!params.provider || params.provider === account.provider));
  }
  return result;
}

export function analyticsReply(method, params, value, frame) {
  switch (method) {
    case "publicationDesk.analyticsPostLink":
      return postLink(params, value);
    case "publicationDesk.analyticsPostCover": {
      const cover = object({ postId: key, source: optional(oneOf("provider", "cache", "assigned", "export")),
        missing: optional(oneOf("notPublished", "awaitingRefresh", "imageHostUnavailable", "ownerRefreshRequired", "unavailable")) })(value);
      check(cover.postId === params.postId && !!cover.source !== !!cover.missing);
      if (cover.source) cover.image = frame(value.image);
      else check(value.image === undefined);
      return cover;
    }
    case "publicationDesk.refreshAnalytics":
    case "publicationDesk.analyticsRefreshStatus":
      if (method === "publicationDesk.analyticsRefreshStatus" && params.requestId === undefined) {
        const status = object({ done: flag, results: list(object({ targetId: key, refreshing: flag, collection }), 1024) })(value);
        check(!params.targetId || status.results.length === 1 && status.results[0].targetId === params.targetId);
        check(status.done === status.results.every(c => !c.refreshing));
        return status;
      }
      return refreshReply(params, value);
    case "publicationDesk.analyticsOverview":
      return scopedReport(params, object(summary)(value));
    case "publicationDesk.exportAnalytics": {
      const result = object({ file: matching(/^Exports\/analytics-[a-f0-9]{32}\.(?:csv|json)$/), total: count, partial: flag })(value);
      check(result.file.endsWith("." + params.format));
      return result;
    }
    case "publicationDesk.analyticsQuery": {
      if (params.growthInterval) return growthPage(params, value);
      if (params.detail !== "full" && value?.detail === "compact") return compactPage(params, value);
      const result = object({ ...summary, videos: list(video, params.limit ?? 10) })(value);
      if (params.videoId !== undefined) check(result.videos.every(row => row.videoId === params.videoId));
      return scopedReport(params, result);
    }
    case "publicationDesk.videoPerformance": {
      const result = video(value);
      check(result.videoId === params.videoId);
      result.posts.forEach((p, i) => placementDetails(value.posts[i], p));
      return result;
    }
    case "publicationDesk.recipePerformance":
      return object({ ...period, total: count, nextOffset: nullable(count), recipes: list(recipe, params.limit ?? 10) })(value);
    case "publicationDesk.videoEvidence":
      return videoEvidence(params, value, frame);
    case "publicationDesk.addVideoNote":
    case "publicationDesk.dismissFailure":
    case "publicationDesk.renameVideo":
    case "publicationDesk.linkVideoPublication": {
      const result = object({ videoId: key, revision: count, operationId: key })(value);
      check(result.videoId === params.videoId && result.operationId === params.operationId &&
        result.revision === params.expectedRevision + 1);
      return result;
    }
    default:
      throw new Error("Unsupported analytics response");
  }
}
