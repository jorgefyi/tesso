import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { pack, registryFiles, requiredCssVariables } from "../scripts/pack.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8").replace(/\r\n/g, "\n");

test("registry JSON matches its sources", () => {
  for (const file of registryFiles()) {
    assert.equal(read("registry", file), pack(file), `${file}: run node scripts/pack.mjs`);
    assert.doesNotMatch(read("registry", file), /\\r/, file);
  }
});

test("components that ship a shared file know all its past versions", () => {
  const items = registryFiles().map((file) => JSON.parse(read("registry", file)));
  for (const base of fs.readdirSync(path.join(root, "registry/_shared"))) {
    const target = `src/${base}`;
    const union = [...new Set(items.flatMap(({ history }) => history[target] ?? []))].sort();
    const users = items.filter(({ files }) => files.some((file) => file.target === target));
    assert.ok(users.length > 1 && union.length > 1, target);
    for (const { name, history } of users) assert.deepEqual([...history[target]].sort(), union, `${name} ${target}`);
  }
});

test("a variable is required only where it has no fallback", () => {
  assert.deepEqual(requiredCssVariables("a { color: var(--success, var(--primary)); }"), ["--primary"]);
  assert.deepEqual(requiredCssVariables("a { color: var( --ring ); background: var(--card, red); /* var(--input) */ }"), ["--ring"]);
  assert.deepEqual(requiredCssVariables("a { color: var(--card, red); background: var(--card); border-color: var(--card); }"), ["--card"]);
});

test("the site and examples hold the current components", () => {
  // The site's theme.rs also sets the theme-color meta tag.
  for (const file of registryFiles()) {
    const item = JSON.parse(read("registry", file));
    const apps = ["site"];
    if (["button", "card", "dialog", "theme-toggle"].includes(item.name)) apps.push("examples/counter-themed");
    if (["button", "card", "field", "input", "textarea"].includes(item.name)) apps.push("examples/editor");
    for (const app of apps) {
      for (const { target, content } of item.files) {
        if (target !== "src/theme.rs") assert.equal(read(app, target), content, `${app}/${target}`);
      }
      assert.ok(read(app, "public/tesso.css").includes(item.css.content.trim()), `${app} ${item.name} CSS`);
    }
  }
});

test("component CSS does not put inherit in the font shorthand with other values", () => {
  for (const file of registryFiles()) {
    assert.doesNotMatch(JSON.parse(read("registry", file)).css.content, /font:[^;]+ inherit;/, file);
  }
});
