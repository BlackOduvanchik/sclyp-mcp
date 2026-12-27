import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ADAPTER } from "../plugins/sclyp/server/lib/catalog.generated.mjs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const metadata = (path) => JSON.parse(read(path));

test("the registry and each client install the same release as the server", () => {
  for (const file of ["package.json", "server.json", "plugins/sclyp/manifest.json",
    "plugins/sclyp/plugin.json", "plugins/sclyp/.claude-plugin/plugin.json"]) {
    assert.equal(metadata(file).version, ADAPTER.version, file);
  }
  const registry = metadata("server.json");
  assert.equal(registry.packages[0].identifier,
    registry.repository.url + "/releases/download/v" + ADAPTER.version + "/sclyp.mcpb");
});

test("both guides link to desktop setup and the app's current publishing rules", () => {
  for (const file of ["README.md", "plugins/sclyp/README.md"]) {
    const guide = read(file);
    for (const path of ["plugins/chatgpt", "features/tracking", "docs/publishing"]) {
      assert.ok(guide.includes("https://sclyp.app/" + path + "/"), file + " missing " + path);
    }
    assert.match(guide, /ChatGPT[\s\S]*Codex[\s\S]*get_status/);
  }
});

test("publishing instructions describe this app release and leave delivery to the user", () => {
  for (const file of ["README.md", "plugins/sclyp/README.md", "plugins/sclyp/skills/sclyp-edit/SKILL.md"]) {
    const copy = read(file);
    assert.ok(copy.includes("Sclyp " + ADAPTER.version), file + " has no current release");
    assert.match(copy, /closed Instagram beta/i, file);
    assert.match(copy, /TikTok Inbox/i, file);
    assert.match(copy, /YouTube Studio/i, file);
    assert.doesNotMatch(copy, /cannot sign in to YouTube, TikTok or Instagram/i, file);
  }
});
