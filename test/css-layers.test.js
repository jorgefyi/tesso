import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ADDED_TOKEN_IDS } from "../src/tokens-css.js";

const registry = path.resolve(import.meta.dirname, "../registry");
const load = (name) => JSON.parse(fs.readFileSync(path.join(registry, name), "utf8"));

// tesso.css is linked before Tailwind. Without this order, preflight lands in a later
// layer than the components and wipes their padding, fills, and sizes.
test("every component declares the layer order first", () => {
  for (const file of fs.readdirSync(registry).filter((name) => name.endsWith(".json"))) {
    assert.match(
      load(file).css.content,
      /^@layer properties, theme, base, components, utilities;\n\n@layer components \{/,
      file,
    );
  }
});

// These rules have equal specificity, so the later one wins.
test("button variants and sizes come after the rules they override", () => {
  const button = load("button.json");
  const css = button.css.content;
  const at = (rule, from = 0) => {
    const index = css.indexOf(`\n  ${rule}`, from);
    assert.notEqual(index, -1, rule);
    return index;
  };
  const body = (start) => css.slice(start, css.indexOf("\n  }", start));
  const base = at(".tesso-button {");

  for (const [variant, fill, text] of [
    ["primary", "primary", "primary-foreground"],
    ["secondary", "secondary", "secondary-foreground"],
  ]) {
    const rule = body(at(`.tesso-button-${variant} {`, base));
    assert.ok(rule.includes(`background-color: var(--${fill});`), variant);
    assert.ok(rule.includes(`\n    color: var(--${text});`), variant);
  }
  const danger = body(at(".tesso-button-danger {", base));
  assert.ok(danger.includes("background-color: var(--destructive);"));
  // Token files from before 0.10.0 have no --destructive-foreground.
  assert.ok(danger.includes("color: var(--destructive-foreground, var(--primary-foreground));"));
  for (const size of ["sm", "lg"]) {
    const selector = `.tesso-button-${size}`;
    assert.ok(at(`${selector} {`) > base, size);
    assert.ok(at(`${selector}:has(> svg:only-child) {`) > at(".tesso-button:has(> svg:only-child) {"), size);
    for (const property of ["min-height", "padding", "font-size"]) {
      assert.ok(body(at(`${selector} {`)).includes(`\n    ${property}: `), `${size} ${property}`);
    }
  }
  // The shorthand resets the size and weight, so it has to come first.
  assert.match(body(base), /font: inherit;\n\s+font-size: [^;]+;\n\s+font-weight: [^;]+;\n\s+line-height: /);

  // Button::classes() picks the class names.
  const source = button.files.find((file) => file.target === "src/button.rs").content;
  for (const name of ["primary", "secondary", "quiet", "danger", "sm", "md", "lg"]) {
    assert.ok(source.includes(`tesso-button-${name}`), name);
  }
});

test("buttons and form controls have no gradients or shadows", () => {
  for (const name of ["button", "theme-toggle", "field", "label", "input", "textarea", "select", "checkbox", "radio-group", "switch"]) {
    assert.doesNotMatch(load(`${name}.json`).css.content, /gradient\(|shadow/, name);
  }
});

test("a token the starter added later always has a fallback", () => {
  for (const file of fs.readdirSync(registry).filter((name) => name.endsWith(".json"))) {
    const required = load(file).cssVariables.filter((name) => ADDED_TOKEN_IDS.includes(name.slice(2)));
    assert.deepEqual(required, [], file);
  }
});

// oklch gives a gray hue 0, so a tinted color mixed with a gray turns pink.
test("components mix two colors in oklab", () => {
  for (const file of fs.readdirSync(registry).filter((name) => name.endsWith(".json"))) {
    for (const [line] of load(file).css.content.matchAll(/^.*color-mix\(in oklch.*$/gm)) {
      assert.match(line, /, transparent\)/, `${file}: ${line.trim()}`);
    }
  }
});
