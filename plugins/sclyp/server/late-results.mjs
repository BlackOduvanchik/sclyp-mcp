import { createHash, randomUUID } from "node:crypto";
import { hasOperationId } from "./tools.mjs";
import { desktopPublication, draftDeliveries } from "./bridge-client.mjs";

const RETENTION_MS = 30 * 60_000;
const MAX_ENTRIES = 16;
const validId = value => typeof value === "string" && /^[A-Za-z0-9._:-]{1,120}$/.test(value);

function fingerprint(args) {
  const json = JSON.stringify(args, (_, value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  });
  return createHash("sha256").update(json).digest("hex");
}

function outcome({ name: tool, method }, value, error) {
  const code = error?.code ?? (value?.ok === false ? value.code : undefined);
  if (code !== "OPERATION_ALREADY_APPLIED" && error?.envelope?.v === 1 && error.envelope.mutation === "applied" && Number.isSafeInteger(error.envelope.seq) && error.envelope.seq >= 0) {
    return { state: "committed", seq: error.envelope.seq };
  }
  if (code === "OPERATION_ALREADY_APPLIED") {
    const seq = error?.envelope?.seq ?? error?.envelope?.params?.seq ?? value?.seq;
    if (Number.isSafeInteger(seq) && seq >= 0) return { state: "committed", code, seq };
    const details = error?.message?.split("\n")[1];
    try {
      const row = JSON.parse(details);
      if (row.code === code && Number.isSafeInteger(row.seq)) return { state: "committed", code, seq: row.seq };
    } catch {   }
    return { state: "committed", code };
  }
  if (error || code) return { state: "failed", code: typeof code === "string" && /^[A-Z0-9_]{1,63}$/.test(code) ? code : "INTERNAL" };
  if (draftDeliveries.has(method)) return value?.queued === true
    ? { state: "committed", revision: value.revision, queued: true }
    : { state: "failed", code: "PUBLISH_UNCERTAIN" };
  if (tool === "prepare_publication_batch" && Array.isArray(value?.items)) {
    const prepared = value.items.filter(item => item.draftId).length;
    const failed = value.items.length - prepared;
    return { state: !prepared ? "failed" : failed ? "partial" : "committed", prepared, failed };
  }
  return { state: "committed",
    ...(Number.isSafeInteger(value?.revision) && { revision: value.revision }),
    ...(validId(value?.jobId) && { jobId: value.jobId }) };
}

function notice({ tool, operationId, state, code, revision, seq, jobId, prepared, failed }, publication, delivery) {
  const id = operationId ? " (operationId " + operationId + ")" : "";
  const result = prepared !== undefined ? "prepared " + prepared + " of " + (prepared + failed) + " drafts. Check list_publications before retrying"
    : state === "failed" && ["add_video_note", "rename_analytics_video", "dismiss_failed_publication", "link_video_publication"].includes(tool) &&
      ["PUBLISH_CANCELLED", "PUBLISH_UNCERTAIN", "TIMEOUT", "BRIDGE_DISCONNECTED"].includes(code)
    ? "returned " + code + ". Check get_video_performance before retrying the local change"
    : delivery && state === "failed"
    ? "returned " + code + ". Check get_publication_status before any retry. Never repeat an uncertain upload"
    : state === "failed" && publication && ["PUBLISH_CANCELLED", "PUBLISH_UNCERTAIN"].includes(code)
    ? "returned " + code + ". Some drafts may already exist. Check list_publications and get_publication_status before any retry"
    : state === "failed" && ["TIMEOUT", "BRIDGE_DISCONNECTED"].includes(code)
    ? "returned " + code + " with an unknown outcome. Check " +
      (publication ? "list_publications and get_publication_status before any retry" : "get_state before repeating")
    : state === "failed" ? "returned " + code
    : delivery ? delivery.late
    : tool === "execute_youtube_order" ? "returned an order receipt. Verify each upload with get_publication_status"
    : jobId ? "started job " + jobId
    : seq !== undefined ? "was already applied at journal entry " + seq
    : revision !== undefined ? "finished at revision " + revision : "finished";
  return "Earlier " + tool + id + " was cancelled by the client but " + result + ".";
}

export class LateResults {
  #entries = [];
  #target = 0;

  changedTarget() { this.#target++; }

  #recent(chatKey) {
    const now = Date.now();
    this.#entries = this.#entries.filter(entry => now - entry.at < RETENTION_MS);
    return this.#entries.filter(entry => entry.chatKey === chatKey);
  }

  begin(tool, args, chatKey, signal) {
    if (!tool.mutation && !["create_project", "open_project", "save_project", "save_project_as"].includes(tool.name)) return;
    const nested = tool.name === "reels_project_action";
    const supplied = tool.mutation && hasOperationId(tool, args);
    const input = nested ? args.request : args;
    const explicit = supplied ? input.operationId : undefined;
    if (supplied && !validId(explicit)) return;
    const payload = supplied ? { ...input, operationId: undefined } : input;
    const argsHash = fingerprint(nested ? { ...args, request: payload } : payload);
    const target = desktopPublication(tool.method, args) ? null : this.#target;
    const previous = tool.mutation && this.#recent(chatKey).findLast(entry =>
      entry.target === target && entry.result.tool === tool.name && entry.argsHash === argsHash
      && (!supplied || explicit === entry.result.operationId));
    const generated = tool.mutation && !supplied ? previous?.result.operationId ?? randomUUID() : undefined;
    const operationId = explicit ?? generated;
    const result = { tool: tool.name, ...(operationId && { operationId }), state: "running" };
    const remember = () => {
      this.#recent(chatKey);
      if (previous) this.#entries = this.#entries.filter(entry => entry !== previous);
      const publication = target === null || tool.method?.startsWith("publication.");
      this.#entries.push({ at: Date.now(), chatKey, target, argsHash, result, publication,
        delivery: draftDeliveries.get(tool.method), announced: false });
      if (this.#entries.length > MAX_ENTRIES) this.#entries.shift();
    };
    return {
      generated,
      replayed: value => Boolean(previous && previous.result.state !== "failed"
        && (tool.name !== "prepare_publication_batch" ||
          (previous.result.state === "committed" && !value?.items?.some(item => item.error)))
        && (!previous.result.jobId || previous.result.jobId === value?.jobId)),
      observe(promise) {
        signal.addEventListener("abort", remember, { once: true });
        const settle = receipt => {
          Object.assign(result, receipt);
          if (previous && tool.name !== "prepare_publication_batch" && receipt.state === "committed" &&
              (previous.result.state === "running" || receipt.code === "OPERATION_ALREADY_APPLIED")) {
            Object.assign(previous.result, receipt);
          }
        };
        promise.then(value => {
          if (result.state === "running") settle(outcome(tool, value));
        }, error => {
          if (result.state === "running") settle(outcome(tool, null, error));
        });
      },
    };
  }

  list(chatKey) {
    return this.#recent(chatKey).map(entry => ({ ...entry.result }));
  }

  announce(chatKey, reply) {
    const ready = this.#recent(chatKey).filter(entry => !entry.announced && entry.result.state !== "running");
    if (!ready.length) return;
    const lines = [];
    let remaining = reply.isError ? 9999 - reply.content.reduce((n, block) => n + block.text.length, 0) : Infinity;
    for (const entry of ready) {
      const line = notice(entry.result, entry.publication, entry.delivery);
      if (line.length + 1 > remaining) break;
      remaining -= line.length + 1;
      lines.push(line);
      entry.announced = true;
    }
    if (!lines.length) return;
    const text = lines.join("\n");
    if (reply.isError) reply.content[0].text += "\n" + text;
    else reply.content.unshift({ type: "text", text });
  }
}
