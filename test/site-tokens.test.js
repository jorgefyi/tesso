import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { contrastRatio, parseOklch, STATUS_CONTRAST_PAIRS } from "../src/css-tokens.js";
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

/** The ring follows `--primary`. */
const color = (colors, id) => parseOklch(colors[/^var\(--(.+)\)$/.exec(colors[id])?.[1] ?? id]);

test("starter control outlines and the focus ring have 3:1 contrast on every surface", () => {
  for (const colors of [LIGHT_COLORS, DARK_COLORS]) {
    for (const line of ["input", "ring"]) {
      for (const surface of ["background", "card", "popover", "muted"]) {
        const ratio = contrastRatio(color(colors, line), color(colors, surface));
        assert.ok(ratio >= 3, `--${line} ${colors[line]} on --${surface} is ${ratio.toFixed(2)}:1`);
      }
    }
  }
});

test("starter status colors have 4.5:1 contrast as text on a card", () => {
  assert.deepEqual(STATUS_CONTRAST_PAIRS.map(([id]) => id), ["success", "warning", "info", "destructive"]);
  for (const [theme, colors] of Object.entries({ light: LIGHT_COLORS, dark: DARK_COLORS })) {
    for (const [text, id] of STATUS_CONTRAST_PAIRS) {
      const ratio = contrastRatio(parseOklch(colors[text]), parseOklch(colors[id]));
      assert.ok(ratio >= 4.5, `--${text} on --${id} in ${theme} is ${ratio.toFixed(2)}:1`);
    }
  }
});
