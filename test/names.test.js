import assert from "node:assert/strict";
import test from "node:test";
import { rewriteLegacyVariables, unmappedLegacyNames } from "../src/names.js";
import { TOKEN_IDS } from "../src/tokens-css.js";

// A name in one of these, set on `:root`, would override the utilities that namespace owns.
test("starter names stay outside Tailwind theme namespaces", () => {
  const reserved =
    /^(?:color|font|text|tracking|leading|breakpoint|container|spacing|radius|(?:inset-|drop-)?shadow|blur|perspective|aspect|ease|animate)-|^spacing$/;
  assert.deepEqual(TOKEN_IDS.filter((id) => reserved.test(id)), []);
});

test("legacy --ft- names map only when a kept token exists", () => {
  const text = [
    "color: var(--ft-color-fg);",
    "background: var(--ft-color-bg);",
    "accent: var(--ft-color-accent);",
    "on-accent: var(--ft-color-accent-fg);",
    "step: var(--ft-color-accent-9);",
    "success: var(--ft-color-success);",
    "radius: var(--ft-radius-md);",
    "font: var(--ft-font-family-sans);",
    "space: var(--ft-space-4);",
  ].join("\n");
  const next = rewriteLegacyVariables(text);
  assert.match(next, /var\(--foreground\)/);
  assert.match(next, /var\(--background\)/);
  assert.match(next, /var\(--primary\)/);
  assert.match(next, /var\(--primary-foreground\)/);
  assert.match(next, /var\(--ft-color-accent-9\)/);
  assert.match(next, /var\(--ft-color-success\)/);
  assert.match(next, /var\(--ft-radius-md\)/);
  assert.match(next, /var\(--ft-font-family-sans\)/);
  assert.match(next, /var\(--ft-space-4\)/);
  assert.deepEqual(unmappedLegacyNames(next), [
    "--ft-color-accent-9",
    "--ft-color-success",
    "--ft-font-family-sans",
    "--ft-radius-md",
    "--ft-space-4",
  ]);
});
