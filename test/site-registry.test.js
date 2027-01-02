import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { DEFAULT_CONFIG } from "../src/constants.js";
import { GROUPS } from "../site/build-docs.mjs";

const repo = path.resolve(import.meta.dirname, "..");
const registry = path.join(repo, "registry");
const outDir = path.join(repo, "site", "public", "r");

test("the site build copies registry JSON to /r", () => {
  const result = spawnSync(process.execPath, ["build-registry.mjs"], {
    cwd: path.join(repo, "site"),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  const source = fs.readFileSync(path.join(registry, "button.json"), "utf8");
  assert.equal(fs.readFileSync(path.join(outDir, "button.json"), "utf8"), source);
  const schema = path.basename(new URL(DEFAULT_CONFIG.$schema).pathname);
  assert.equal(fs.readFileSync(path.join(outDir, "..", schema), "utf8"), fs.readFileSync(path.join(repo, schema), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(outDir, "index.json"), "utf8"));
  assert.equal(index.registry, "https://tesso.fyi/r/");
  assert.deepEqual(
    index.components.map((item) => item.name),
    fs.readdirSync(registry).filter((name) => name.endsWith(".json")).map((name) => path.basename(name, ".json")).sort(),
  );
  assert.equal(index.components[0].files, undefined);
  for (const item of index.components) {
    const json = JSON.parse(fs.readFileSync(path.join(registry, `${item.name}.json`), "utf8"));
    assert.deepEqual(item, {
      name: json.name,
      kind: json.kind ?? "component",
      title: json.title,
      description: json.description,
      dependencies: json.dependencies ?? [],
      group: item.group,
      fusor: json.fusor,
      tessoUi: json.tessoUi,
      webSysFeatures: json.cargo?.webSysFeatures ?? [],
      docsUrl: `https://tesso.fyi/docs/${json.name}`,
    });
    assert.ok(GROUPS[item.group]?.includes(item.name), item.name);
    assert.match(item.fusor, /\d/, item.name);
    assert.match(item.tessoUi, /\d/, item.name);
  }
});
