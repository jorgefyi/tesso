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

/** 18 colors plus `--radius`, in the order `init` writes them. */
export const TOKEN_IDS = [...SEMANTIC_COLOR_IDS, "radius"];

export function tokenName(id, prefix = "") {
  return prefix ? `--${prefix}-${id}` : `--${id}`;
}

/** Starter stylesheet. The project owns the file after `init` writes it. */
export function renderTokensCss(prefix = "") {
  const light = [
    ...SEMANTIC_COLOR_IDS.map((id) => [id, LIGHT_COLORS[id]]),
    ["radius", RADIUS],
  ].sort((a, b) => a[0].localeCompare(b[0]));
  const dark = SEMANTIC_COLOR_IDS.map((id) => [id, DARK_COLORS[id]]).sort((a, b) =>
    a[0].localeCompare(b[0]),
  );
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
