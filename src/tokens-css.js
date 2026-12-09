import { SEMANTIC_COLOR_IDS } from "./names.js";

/** Light values. Tailwind v4 neutral scale, with red-600 for destructive. */
export const LIGHT_COLORS = {
  accent: "oklch(97% 0 0)",
  "accent-foreground": "oklch(20.5% 0 0)",
  background: "oklch(98.5% 0 0)",
  border: "oklch(92.2% 0 0)",
  card: "oklch(97% 0 0)",
  "card-foreground": "oklch(20.5% 0 0)",
  destructive: "oklch(57.7% 0.245 27.325)",
  foreground: "oklch(20.5% 0 0)",
  input: "oklch(92.2% 0 0)",
  muted: "oklch(97% 0 0)",
  "muted-foreground": "oklch(43.9% 0 0)",
  popover: "oklch(98.5% 0 0)",
  "popover-foreground": "oklch(20.5% 0 0)",
  primary: "oklch(20.5% 0 0)",
  "primary-foreground": "oklch(98.5% 0 0)",
  ring: "oklch(70.8% 0 0)",
  secondary: "oklch(97% 0 0)",
  "secondary-foreground": "oklch(20.5% 0 0)",
};

/** Dark values. Same neutral scale, with red-400 for destructive. `--radius` stays on `:root`. */
export const DARK_COLORS = {
  accent: "oklch(26.9% 0 0)",
  "accent-foreground": "oklch(98.5% 0 0)",
  background: "oklch(14.5% 0 0)",
  border: "oklch(26.9% 0 0)",
  card: "oklch(20.5% 0 0)",
  "card-foreground": "oklch(98.5% 0 0)",
  destructive: "oklch(70.4% 0.191 22.216)",
  foreground: "oklch(98.5% 0 0)",
  input: "oklch(26.9% 0 0)",
  muted: "oklch(26.9% 0 0)",
  "muted-foreground": "oklch(70.8% 0 0)",
  popover: "oklch(20.5% 0 0)",
  "popover-foreground": "oklch(98.5% 0 0)",
  primary: "oklch(98.5% 0 0)",
  "primary-foreground": "oklch(20.5% 0 0)",
  ring: "oklch(55.6% 0 0)",
  secondary: "oklch(26.9% 0 0)",
  "secondary-foreground": "oklch(98.5% 0 0)",
};

export const RADIUS = "0.625rem";

/**
 * Structural tokens on `:root` (and elevation also on `.dark`).
 * Names stay outside Tailwind theme namespaces; the `@theme` bridge maps them.
 */
export const STRUCTURAL_ROOT = {
  "space-1": "0.25rem",
  "space-2": "0.5rem",
  "space-3": "0.75rem",
  "space-4": "1rem",
  "space-5": "1.25rem",
  "space-6": "1.5rem",
  "type-xs": "0.75rem",
  "type-sm": "0.875rem",
  "type-base": "1rem",
  "type-lg": "1.125rem",
  "type-xl": "1.25rem",
  "lead-tight": "1.25",
  "lead-normal": "1.5",
  "track-tight": "-0.005em",
  "corner-tight": "calc(var(--radius) - 2px)",
  "corner-wide": "calc(var(--radius) + 2px)",
  "corner-wider": "calc(var(--radius) + 6px)",
  elevation:
    "0 1px 1px color-mix(in oklch, var(--foreground) 8%, transparent), 0 4px 2px color-mix(in oklch, var(--foreground) 6%, transparent)",
  "elevation-lg":
    "0 0.75rem 2rem color-mix(in oklch, var(--foreground) 18%, transparent)",
  duration: "150ms",
  ease: "ease-out",
  "disabled-opacity": "0.55",
};

/** Elevation flips under `.dark` so depth stays visible on dark surfaces. */
export const STRUCTURAL_DARK = {
  elevation: "0 0 0 1px color-mix(in oklch, var(--foreground) 10%, transparent)",
  "elevation-lg": "0 0 0 1px color-mix(in oklch, var(--foreground) 14%, transparent)",
};

export const STRUCTURAL_IDS = Object.keys(STRUCTURAL_ROOT);
export const STRUCTURAL_DARK_IDS = Object.keys(STRUCTURAL_DARK);

/** Colors, radius, and structural tokens `init` writes / `check` requires on `:root`. */
export const TOKEN_IDS = [...SEMANTIC_COLOR_IDS, "radius", ...STRUCTURAL_IDS];

export function tokenName(id, prefix = "") {
  return prefix ? `--${prefix}-${id}` : `--${id}`;
}

/** Starter stylesheet. The project owns the file after `init` writes it. */
export function renderTokensCss(prefix = "") {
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
    ...light.map(([id, value]) => `  ${tokenName(id, prefix)}: ${value};`),
    "}",
    "",
    ".dark {",
    ...dark.map(([id, value]) => `  ${tokenName(id, prefix)}: ${value};`),
    "}",
    "",
  ];
  return lines.join("\n");
}
