import { ADDED_COLOR_IDS, BASE_COLOR_IDS, SEMANTIC_COLOR_IDS } from "./names.js";

/** Light values. Grays with a little blue in them. `--primary` is ink, so the starter has no brand color of its own. */
export const LIGHT_COLORS = {
  accent: "oklch(95% 0.006 262)",
  "accent-foreground": "oklch(22% 0.015 262)",
  background: "oklch(99.2% 0.002 262)",
  border: "oklch(90.5% 0.008 262)",
  card: "oklch(100% 0 0)",
  "card-foreground": "oklch(22% 0.015 262)",
  destructive: "oklch(51% 0.19 27)",
  "destructive-foreground": "oklch(99% 0.005 27)",
  foreground: "oklch(22% 0.015 262)",
  info: "oklch(45% 0.09 232)",
  input: "oklch(64% 0.016 262)",
  muted: "oklch(97% 0.004 262)",
  "muted-foreground": "oklch(47% 0.018 262)",
  popover: "oklch(100% 0 0)",
  "popover-foreground": "oklch(22% 0.015 262)",
  primary: "oklch(24% 0.015 262)",
  "primary-foreground": "oklch(99% 0.005 262)",
  ring: "var(--primary)",
  secondary: "oklch(100% 0 0)",
  "secondary-foreground": "oklch(22% 0.015 262)",
  success: "oklch(44% 0.1 158)",
  warning: "oklch(50% 0.12 68)",
};

/** Dark values. `--radius` stays on `:root`. */
export const DARK_COLORS = {
  accent: "oklch(26% 0.017 262)",
  "accent-foreground": "oklch(95% 0.005 262)",
  background: "oklch(16.5% 0.012 262)",
  border: "oklch(30% 0.018 262)",
  card: "oklch(19.5% 0.013 262)",
  "card-foreground": "oklch(95% 0.005 262)",
  destructive: "oklch(72% 0.16 24)",
  "destructive-foreground": "oklch(17% 0.03 27)",
  foreground: "oklch(95% 0.005 262)",
  info: "oklch(78% 0.09 232)",
  input: "oklch(56% 0.02 262)",
  muted: "oklch(21.5% 0.014 262)",
  "muted-foreground": "oklch(73% 0.016 262)",
  popover: "oklch(22.5% 0.015 262)",
  "popover-foreground": "oklch(95% 0.005 262)",
  primary: "oklch(95% 0.005 262)",
  "primary-foreground": "oklch(17% 0.03 262)",
  ring: "var(--primary)",
  secondary: "oklch(22.5% 0.015 262)",
  "secondary-foreground": "oklch(95% 0.005 262)",
  success: "oklch(78% 0.13 158)",
  warning: "oklch(82% 0.13 78)",
};

const RADIUS = "0.625rem";

/**
 * Structural tokens on `:root` (and elevation also on `.dark`).
 * Names stay outside Tailwind theme namespaces; the `@theme` bridge maps them.
 */
const STRUCTURAL_ROOT = {
  "space-1": "0.25rem",
  "space-2": "0.5rem",
  "space-3": "0.75rem",
  "space-4": "1rem",
  "space-5": "1.25rem",
  "space-6": "1.5rem",
  "space-8": "2rem",
  "type-family": "system-ui, sans-serif",
  "type-xs": "0.8125rem",
  "type-sm": "0.875rem",
  "type-base": "1rem",
  "type-lg": "1.125rem",
  "type-xl": "1.375rem",
  "type-2xl": "1.75rem",
  "type-3xl": "2.25rem",
  "lead-tight": "1.25",
  "lead-normal": "1.5",
  "track-tight": "-0.01em",
  "control-sm": "1.75rem",
  "control-md": "2.25rem",
  "control-lg": "2.75rem",
  "corner-tight": "calc(var(--radius) - 4px)",
  "corner-tightest": "calc(var(--radius) - 7px)",
  thread: "2px",
  elevation: "0 1px 2px oklch(22% 0.03 262 / 0.1)",
  "elevation-lg": "0 1px 2px oklch(22% 0.03 262 / 0.06), 0 12px 32px -8px oklch(22% 0.03 262 / 0.22)",
  duration: "130ms",
  ease: "cubic-bezier(0.2, 0, 0, 1)",
  "disabled-opacity": "0.5",
};

/** Elevation flips under `.dark` so depth stays visible on dark surfaces. */
const STRUCTURAL_DARK = {
  elevation: "0 0 0 1px oklch(100% 0 0 / 0.06)",
  "elevation-lg": "0 0 0 1px oklch(100% 0 0 / 0.06), 0 16px 40px -8px oklch(0% 0 0 / 0.6)",
};

/**
 * Tokens the starter has since 0.10.0. Older token files can leave them out, so a
 * component that reads one gives a fallback: `var(--control-md, 2.25rem)`.
 */
export const ADDED_TOKEN_IDS = [
  ...ADDED_COLOR_IDS,
  "space-8",
  "type-family",
  "type-2xl",
  "type-3xl",
  "control-sm",
  "control-md",
  "control-lg",
  "corner-tightest",
  "thread",
];

export const STRUCTURAL_IDS = Object.keys(STRUCTURAL_ROOT);
export const STRUCTURAL_DARK_IDS = Object.keys(STRUCTURAL_DARK);

/** Tokens `check` requires on `:root`. */
export const BASE_TOKEN_IDS = [...BASE_COLOR_IDS, "radius", ...STRUCTURAL_IDS].filter((id) => !ADDED_TOKEN_IDS.includes(id));

/** Tokens `init` writes on `:root`: the required ones and the optional ones. */
export const TOKEN_IDS = [...SEMANTIC_COLOR_IDS, "radius", ...STRUCTURAL_IDS];

/** Starter stylesheet. The project owns the file after `init` writes it. */
export function renderTokensCss() {
  const light = [
    ...SEMANTIC_COLOR_IDS.map((id) => [id, LIGHT_COLORS[id]]),
    ["radius", RADIUS],
    ...STRUCTURAL_IDS.map((id) => [id, STRUCTURAL_ROOT[id]]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  const dark = [
    ...SEMANTIC_COLOR_IDS.map((id) => [id, DARK_COLORS[id]]),
    ...STRUCTURAL_DARK_IDS.map((id) => [id, STRUCTURAL_DARK[id]]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  const lines = [
    "/* Design tokens. Edit these values; tesso check reads this file. */",
    "",
    ":root {",
    ...light.map(([id, value]) => `  --${id}: ${value};`),
    "}",
    "",
    ".dark {",
    ...dark.map(([id, value]) => `  --${id}: ${value};`),
    "}",
    "",
  ];
  return lines.join("\n");
}
