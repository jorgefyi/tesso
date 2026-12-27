import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { unifiedDiff } from "../src/diff.js";
import { DARK_COLORS, LIGHT_COLORS, renderTokensCss } from "../src/tokens-css.js";

const site = path.resolve(import.meta.dirname, "..", "site");
const config = JSON.parse(fs.readFileSync(path.join(site, "tesso.config.json"), "utf8"));

function regenerateHint() {
  return [
    `Regenerate: node -e "import('./src/tokens-css.js').then(m=>process.stdout.write(m.renderTokensCss()))" > site/${config.outFile}`,
    "PowerShell > writes UTF-16. Use Git Bash, or Set-Content -NoNewline -Encoding utf8.",
  ].join("\n");
}

function assertStarterTokens(written, label) {
  const expected = renderTokensCss();
  if (written === expected) return;
  assert.fail(`${regenerateHint()}\n\n${unifiedDiff(label, written, expected)}`);
}

test("site/public/tokens.css is what tesso init writes for site/tesso.config.json", () => {
  const written = fs
    .readFileSync(path.join(site, config.outFile), "utf8")
    .replace(/\r\n/g, "\n");
  assertStarterTokens(written, `site/${config.outFile}`);
});

test("theme-color is the starter background in each theme", () => {
  const read = (file) => fs.readFileSync(path.join(site, file), "utf8").replace(/\s+/g, " ");
  const [light, dark] = [LIGHT_COLORS.background, DARK_COLORS.background];
  const page = read("web/index.html");
  assert.ok(page.includes(`<meta name="theme-color" content="${light}" />`));
  assert.ok(page.includes(`contains("dark") ? "${dark}" : "${light}"`));
  assert.ok(read("src/theme.rs").includes(`if theme == "dark" { "${dark}" } else { "${light}" }`));
});
