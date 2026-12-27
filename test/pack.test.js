import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { pack, registryFiles } from "../scripts/pack.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8").replace(/\r\n/g, "\n");

test("registry JSON matches its sources", () => {
  for (const file of registryFiles()) {
    assert.equal(read("registry", file), pack(file), `${file}: run node scripts/pack.mjs`);
    assert.doesNotMatch(read("registry", file), /\\r/, file);
  }
});

test("the site and example hold the current components", () => {
  // The site's theme.rs also sets the theme-color meta tag.
  for (const file of registryFiles()) {
    const item = JSON.parse(read("registry", file));
    const example = ["button", "card", "dialog"].includes(item.name);
    for (const app of example ? ["site", "examples/counter-themed"] : ["site"]) {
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
