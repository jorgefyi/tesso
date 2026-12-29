import { blank, editLines } from "./text.js";

/**
 * CSS variable names for Tesso tokens.
 *
 * The token file uses plain names (`--background`, `--radius`). Tailwind's
 * theme namespaces (`--color-*`, `--radius-*`, `--font-*`, `--shadow-*`,
 * `--spacing`, …) stay out of that file. `tesso init` writes the `@theme inline`
 * bridge into the app's Tailwind stylesheet, where those namespaces belong.
 */

/**
 * Semantic colors every theme defines. The CSS name is the id.
 * There is no `--destructive-foreground`.
 */
export const BASE_COLOR_IDS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "border",
  "input",
  "ring",
];

/** Status colors the starter has since 0.9.0. Older token files can leave them out. */
export const STATUS_COLOR_IDS = ["success", "warning", "info"];

/** Every starter color. */
export const SEMANTIC_COLOR_IDS = [...BASE_COLOR_IDS, ...STATUS_COLOR_IDS];

/**
 * Old fusor-tokens ids that still have a kept token.
 * A rewrite does not consume a longer
 * `--ft-` name (`--ft-color-accent-9` stays; `--ft-color-accent` becomes `--primary`).
 * Ids with no kept equivalent are not listed: migrate leaves those `--ft-*` names alone.
 */
const LEGACY_ID_NAMES = {
  "color.bg": "background",
  "color.bg.subtle": "card",
  "color.bg.muted": "muted",
  "color.fg": "foreground",
  "color.fg.muted": "muted-foreground",
  "color.border": "border",
  "color.accent": "primary",
  "color.accent.fg": "primary-foreground",
  "color.danger": "destructive",
  "color.focus.ring": "ring",
};

/** Pairs of `--ft-old` → `--new`. */
function legacyVariableRewrites() {
  return Object.entries(LEGACY_ID_NAMES).map(([id, plain]) => [`--ft-${id.replaceAll(".", "-")}`, `--${plain}`]);
}

export function rewriteLegacyVariables(text) {
  let next = text;
  for (const [from, to] of legacyVariableRewrites()) {
    next = next.replace(new RegExp(`${escapeRegExp(from)}(?![A-Za-z0-9-])`, "g"), to);
  }
  return next;
}

/** `--ft-*` names still present after a rewrite. Sorted, unique. */
export function unmappedLegacyNames(text) {
  return [...new Set(text.match(/--ft-[A-Za-z0-9-]+/g) ?? [])].sort();
}

const THEME_MARKER = "/* tesso:theme */";

/**
 * `@theme inline` block. Colors and structural tokens live as plain names in
 * `tokens.css`; this bridge fills Tailwind's reserved namespaces.
 */
function renderThemeInline() {
  const lines = [THEME_MARKER, "@theme inline {"];
  for (const name of SEMANTIC_COLOR_IDS) {
    lines.push(`  --color-${name}: var(--${name});`);
  }
  for (const step of [1, 2, 3, 4, 5, 6]) {
    lines.push(`  --spacing-${step}: var(--space-${step});`);
  }
  lines.push("  --text-xs: var(--type-xs);");
  lines.push("  --text-sm: var(--type-sm);");
  lines.push("  --text-base: var(--type-base);");
  lines.push("  --text-lg: var(--type-lg);");
  lines.push("  --text-xl: var(--type-xl);");
  lines.push("  --leading-tight: var(--lead-tight);");
  lines.push("  --leading-normal: var(--lead-normal);");
  lines.push("  --tracking-tight: var(--track-tight);");
  lines.push("  --radius-sm: var(--corner-tight);");
  lines.push("  --radius-md: var(--radius);");
  lines.push("  --radius-lg: var(--radius);");
  lines.push("  --radius-xl: var(--corner-wide);");
  lines.push("  --shadow-sm: var(--elevation);");
  lines.push("  --shadow-md: var(--elevation-lg);");
  lines.push("}");
  return lines.join("\n");
}

/**
 * Insert or replace the bridge. Returns the next file text and whether it changed.
 * A missing file is created with `@import "tailwindcss"` so Fusor can compile it.
 */
export function applyThemeInline(source) {
  const block = renderThemeInline();
  if (source == null) {
    return { text: `@import "tailwindcss";\n\n${block}\n`, changed: true, created: true };
  }
  const text = editLines(source, (css) => placeBridge(css, block));
  return { text, changed: text !== source, created: false };
}

function placeBridge(css, block) {
  const pattern = new RegExp(`${escapeRegExp(THEME_MARKER)}\\s*@theme inline \\{[\\s\\S]*?\\}\\n?`);
  if (pattern.test(css)) return css.replace(pattern, () => `${block}\n`);
  // CSS ignores an @import that follows another rule, so the bridge goes after the last one.
  const code = blank(css, /\/\*[\s\S]*?\*\//g);
  const imports = [...code.matchAll(/@import\s+(?:"[^"]*"|'[^']*'|[^"';])+(?:;|$)/g)];
  if (imports.some((match) => /^@import\s+(?:url\(\s*)?["']tailwindcss["']/.test(match[0]))) {
    const last = imports.at(-1);
    const end = last.index + last[0].trimEnd().length;
    const head = css.slice(0, end);
    return `${head}${head.endsWith(";") ? "" : ";"}\n\n${block}\n${css.slice(end)}`;
  }
  const next = `${block}\n\n${css.replace(/^\n*/, "")}`;
  return next.endsWith("\n") ? next : `${next}\n`;
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
