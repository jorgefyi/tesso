import { ADDED_COLOR_IDS, BASE_COLOR_IDS, STATUS_COLOR_IDS } from "./names.js";
import { ADDED_TOKEN_IDS, BASE_TOKEN_IDS, STRUCTURAL_DARK_IDS, STRUCTURAL_IDS, TOKEN_IDS } from "./tokens-css.js";

/** Text on a surface. */
export const CONTRAST_PAIRS = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "muted"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
];

/** Status colors as text. `check` only warns about these. */
export const STATUS_CONTRAST_PAIRS = [...STATUS_COLOR_IDS, "destructive"].map((id) => [id, "card"]);

/** Lines a person has to see: control outlines and the focus ring (WCAG 1.4.11). */
const LINES = { input: "control outlines", ring: "the focus ring" };

const AA = 4.5;
const AA_LINE = 3;

const LENGTH =
  /^(?:0|-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|ch|ex|vw|vh|vmin|vmax|cm|mm|in|pt|pc|q|lh|rlh|cap|ic|dvh|svh|lvh|dvw|svw|lvw))$/;

const TIME = /^(?:\d+\.?\d*|\.\d+)m?s$/;

const UNITLESS = /^(?:\d+\.?\d*|\.\d+)$/;

const EASE = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/;

const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`;

const CUBIC_BEZIER = new RegExp(`^cubic-bezier\\(\\s*(${NUMBER})\\s*,\\s*${NUMBER}\\s*,\\s*(${NUMBER})\\s*,\\s*${NUMBER}\\s*\\)$`);

const STEPS = /^steps\(\s*[1-9]\d*\s*(?:,\s*(?:jump-start|jump-end|jump-none|jump-both|start|end)\s*)?\)$/;

const LINEAR = new RegExp(`^linear\\(\\s*${NUMBER}(?:\\s+${NUMBER}%){0,2}(?:\\s*,\\s*${NUMBER}(?:\\s+${NUMBER}%){0,2})+\\s*\\)$`);

const LENGTH_IDS = ["radius", ...STRUCTURAL_IDS.filter((id) => id !== "type-family" && /^(?:space|type|track|corner|control)-|^thread$/.test(id))];

const UNITLESS_IDS = ["lead-tight", "lead-normal", "disabled-opacity"];

/**
 * Read `:root` and `.dark`, require every base token, valid oklch (or a length for
 * radius), structural values, and WCAG AA contrast. Problems with status colors and
 * missing newer tokens are warnings, so older token files still pass. Returns errors and warnings; does not throw.
 */
export function checkTokensCss(css, config) {
  const errors = [];
  const label = config.outFile;
  if (/prefers-color-scheme/.test(stripComments(css))) {
    errors.push(
      `${label} must not use prefers-color-scheme. Put .dark on <html> in the app.`,
    );
  }
  const root = themeMap(css, ":root");
  const darkOnly = themeMap(css, ".dark");
  if (!root) errors.push(`${label} is missing :root.`);
  if (!darkOnly) errors.push(`${label} is missing .dark.`);
  if (!root || !darkOnly) return { errors };

  for (const id of BASE_TOKEN_IDS) {
    if (!root.has(`--${id}`)) errors.push(`${label} is missing --${id} on :root.`);
  }
  for (const id of [...BASE_COLOR_IDS, ...STRUCTURAL_DARK_IDS]) {
    if (!darkOnly.has(`--${id}`)) errors.push(`${label} is missing --${id} on .dark.`);
  }
  if (errors.length) return { errors };

  const dark = new Map(root);
  for (const [name, value] of darkOnly) dark.set(name, value);

  const rootResolved = resolveTheme(root, ":root", label, errors);
  const darkResolved = resolveTheme(dark, ".dark", label, errors);
  if (errors.length) return { errors };

  // A color that is only var(--other) is reported once, on the other.
  const follows = (theme, name) => BASE_COLOR_IDS.includes(parseVar(theme.get(name))?.name.slice(2));
  for (const id of BASE_COLOR_IDS) {
    const name = `--${id}`;
    if (!follows(root, name)) assertColor(rootResolved.get(name), name, ":root", label, errors);
    if (!follows(dark, name)) assertColor(darkResolved.get(name), name, ".dark", label, errors);
  }

  // .dark inherits structure from :root, so only its own overrides are checked there.
  for (const [selector, resolved, declared] of [
    [":root", rootResolved, root],
    [".dark", darkResolved, darkOnly],
  ]) {
    const check = (id, assert) => {
      const name = `--${id}`;
      if (declared.has(name)) assert(resolved.get(name), name, selector, label, errors);
    };
    for (const id of ADDED_COLOR_IDS) check(id, assertColor);
    for (const id of LENGTH_IDS) check(id, assertLength);
    for (const id of UNITLESS_IDS) check(id, assertUnitless);
    check("duration", assertTime);
    check("ease", assertEase);
  }

  for (const id of ["elevation", "elevation-lg"]) {
    const name = `--${id}`;
    assertElevation(rootResolved.get(name), name, ":root", label, errors);
    assertElevation(darkResolved.get(name), name, ".dark", label, errors);
  }
  if (errors.length) return { errors };

  for (const selector of [":root", ".dark"]) {
    const theme = selector === ":root" ? rootResolved : darkResolved;
    for (const [fgId, bgId] of CONTRAST_PAIRS) {
      // Components use --primary-foreground when a newer text color is not in the file.
      const fgName = theme.has(`--${fgId}`) ? `--${fgId}` : "--primary-foreground";
      const bgName = `--${bgId}`;
      const ratio = contrastRatio(parseOklch(theme.get(fgName)), parseOklch(theme.get(bgName)));
      if (ratio + 1e-9 < AA) {
        errors.push(
          `${fgName} on ${bgName} in ${selector} is ${formatRatio(ratio)}:1, below WCAG AA ${AA}:1.`,
        );
      }
    }
  }

  const presentCount = TOKEN_IDS.filter((id) => root.has(`--${id}`)).length;
  return {
    errors,
    warnings: [
      ...addedWarnings(root, label),
      ...lineWarnings({ ":root": rootResolved, ".dark": darkResolved }),
      ...statusWarnings(root, darkOnly, rootResolved, darkResolved, label),
    ],
    summary: `ok: ${label} has ${presentCount} tokens; foreground and background pairs meet WCAG AA ${AA}:1 on :root and .dark`,
  };
}

/** Tokens newer than the file. Components have a fallback for each, so one line is enough. */
function addedWarnings(root, label) {
  const missing = ADDED_TOKEN_IDS.map((id) => `--${id}`).filter((name) => !root.has(name));
  if (missing.length === 0) return [];
  return [`${label} does not have ${missing.join(", ")}. Components use their own values instead. Starter values: https://tesso.fyi/docs/tokens`];
}

/** Warnings, not errors: a token file that passed before still passes. */
function lineWarnings(themes) {
  const warnings = [];
  for (const [selector, theme] of Object.entries(themes)) {
    for (const [id, use] of Object.entries(LINES)) {
      const [ratio, surface] = ["background", "card", "popover"]
        .map((name) => [contrastRatio(parseOklch(theme.get(`--${id}`)), parseOklch(theme.get(`--${name}`))), name])
        .sort(([a], [b]) => a - b)[0];
      if (ratio + 1e-9 >= AA_LINE) continue;
      warnings.push(`--${id} on --${surface} in ${selector} is ${formatRatio(ratio)}:1. Use at least ${AA_LINE}:1 so people can see ${use}.`);
    }
  }
  return warnings;
}

/**
 * Warnings for status colors that are missing, not opaque oklch(), or hard to read as
 * text on a card. Reads what each selector declares: a light value that `.dark`
 * inherits is reported as missing there, not as low contrast.
 */
function statusWarnings(root, darkOnly, rootResolved, darkResolved, label) {
  const warnings = [];
  const themes = [
    [":root", root, rootResolved],
    [".dark", darkOnly, darkResolved],
  ];
  for (const [id, surface] of STATUS_CONTRAST_PAIRS) {
    const name = `--${id}`;
    const missing = themes.filter(([, declared]) => !declared.has(name)).map(([selector]) => selector);
    if (missing.length) {
      warnings.push(`${label} is missing ${name} on ${missing.join(" and ")}. Starter values: https://tesso.fyi/docs/tokens`);
    }
    for (const [selector, declared, resolved] of themes) {
      if (!declared.has(name)) continue;
      const value = resolved.get(name);
      if (value == null) {
        warnings.push(`${label}: ${name} on ${selector} is "${declared.get(name)}", which does not resolve to a color.`);
        continue;
      }
      const invalid = [];
      assertColor(value, name, selector, label, invalid);
      if (invalid.length) {
        warnings.push(...invalid);
        continue;
      }
      const ratio = contrastRatio(parseOklch(value), parseOklch(resolved.get(`--${surface}`)));
      if (ratio + 1e-9 < AA) {
        warnings.push(`${name} on --${surface} in ${selector} is ${formatRatio(ratio)}:1, below WCAG AA ${AA}:1.`);
      }
    }
  }
  return warnings;
}

/** Custom property names declared on `:root`, without the leading dashes. */
export function rootCustomProperties(css) {
  const root = themeMap(css, ":root");
  if (!root) return [];
  return [...root.keys()].map((name) => name.slice(2));
}

function themeMap(css, selector) {
  const map = new Map();
  let found = false;
  for (const block of ruleBlocks(stripComments(css))) {
    if (!block.prelude.split(",").some((part) => part.trim() === selector)) continue;
    found = true;
    for (const [name, value] of declarations(block.body)) map.set(name, value);
  }
  return found ? map : null;
}

export function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Rules at the top level and inside at-rules that match `into`. By default only layers, because a rule inside @media does not set the base theme. */
export function ruleBlocks(css, into = /^@layer\b/) {
  const blocks = [];
  const walk = (text) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf("{", i);
      if (open === -1) break;
      // Statements such as @import and `@layer a, b;` can sit before the rule.
      const between = text.slice(i, open);
      const prelude = between.slice(between.lastIndexOf(";") + 1).replace(/\s+/g, " ").trim();
      let depth = 1;
      let j = open + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === "{") depth += 1;
        else if (text[j] === "}") depth -= 1;
        j += 1;
      }
      const body = text.slice(open + 1, j - 1);
      if (into.test(prelude)) walk(body);
      else if (prelude && !prelude.startsWith("@")) blocks.push({ prelude, body });
      i = j;
    }
  };
  walk(css);
  return blocks;
}

function declarations(body) {
  const map = new Map();
  const flat = body.replace(/\{[^{}]*\}/g, " ");
  for (const part of flat.split(";")) {
    const line = part.trim();
    if (!line) continue;
    const match = /^(--[A-Za-z0-9-]+)\s*:\s*([\s\S]+)$/.exec(line);
    if (match) map.set(match[1], match[2].trim().replace(/\s+/g, " "));
  }
  return map;
}

/** Names of the ordinary properties a rule sets, without custom properties or nested rules. */
export function declarationNames(body) {
  const flat = body.replace(/[^;{}]*\{[^{}]*\}/g, " ");
  return flat.split(";").flatMap((part) => /^\s*(-?[a-z][a-z-]*)\s*:/i.exec(part)?.[1].toLowerCase() ?? []);
}

/** Values with `var()` followed. One that cannot be resolved is null, and an error unless it is a status color. */
function resolveTheme(decls, selector, label, errors) {
  const resolved = new Map();
  const resolving = new Set();
  const isStatus = (name) => STATUS_COLOR_IDS.includes(name.slice(2));
  const fail = (name, message) => {
    if (!isStatus(name)) errors.push(message);
    return null;
  };

  const resolveValue = (name, value) => {
    const alias = parseVar(value);
    if (!alias) return value;
    if (decls.has(alias.name)) {
      const target = visit(alias.name);
      // The status color reported nothing itself, so what depends on it does.
      if (target == null && isStatus(alias.name)) {
        return fail(name, `${label}: ${name} on ${selector} is var(${alias.name}), which does not resolve.`);
      }
      return target;
    }
    if (alias.fallback != null) return resolveValue(name, alias.fallback);
    return fail(name, `${label}: ${name} on ${selector} is var(${alias.name}), and ${alias.name} is not set in this theme.`);
  };

  const visit = (name) => {
    if (resolved.has(name)) return resolved.get(name);
    if (resolving.has(name)) {
      return fail(name, `${label}: ${name} on ${selector} refers to itself through var().`);
    }
    resolving.add(name);
    const value = resolveValue(name, decls.get(name));
    resolving.delete(name);
    resolved.set(name, value);
    return value;
  };

  for (const name of decls.keys()) visit(name);
  return resolved;
}

/** `var(--name, fallback)` when that is the whole value. The fallback can hold parentheses. */
function parseVar(value) {
  const match = /^var\(\s*(--[A-Za-z0-9-]+)\s*(?:,([\s\S]*))?\)$/.exec(value.trim());
  if (!match) return null;
  const fallback = match[2]?.trim() || null;
  let depth = 0;
  for (const char of fallback ?? "") {
    if (char === "(") depth += 1;
    else if (char === ")" && --depth < 0) return null;
  }
  return { name: match[1], fallback };
}

function assertColor(value, name, selector, label, errors) {
  if (/^oklch\(/i.test(value)) {
    const parsed = parseOklch(value);
    if (!parsed) {
      errors.push(`${label}: ${name} on ${selector} is "${value}", which is not valid oklch().`);
      return;
    }
    if (!parsed.opaque) {
      errors.push(`${label}: ${name} on ${selector} must be an opaque oklch() color.`);
      return;
    }
    return;
  }
  errors.push(`${label}: ${name} on ${selector} is "${value}", which must be oklch() or var().`);
}

function assertLength(value, name, selector, label, errors) {
  // Letter spacing can be negative. Spacing, type sizes, and radii cannot.
  const negative = value.startsWith("-") && !name.endsWith("track-tight");
  if ((LENGTH.test(value) && !negative) || /^calc\([^;{}]+\)$/.test(value)) return;
  errors.push(`${label}: ${name} on ${selector} is "${value}", which must be a ${negative ? "non-negative " : ""}length or var().`);
}

function assertUnitless(value, name, selector, label, errors) {
  if (!UNITLESS.test(value)) {
    errors.push(`${label}: ${name} on ${selector} is "${value}", which must be a unitless number.`);
  } else if (name.endsWith("opacity") && Number(value) > 1) {
    errors.push(`${label}: ${name} on ${selector} is "${value}", which must be between 0 and 1.`);
  }
}

function assertTime(value, name, selector, label, errors) {
  if (TIME.test(value)) return;
  errors.push(`${label}: ${name} on ${selector} is "${value}", which must be a time such as 150ms.`);
}

function assertEase(value, name, selector, label, errors) {
  if (EASE.test(value) || STEPS.test(value) || LINEAR.test(value)) return;
  const bezier = CUBIC_BEZIER.exec(value);
  if (bezier && [bezier[1], bezier[2]].every((x) => Number(x) >= 0 && Number(x) <= 1)) return;
  errors.push(
    `${label}: ${name} on ${selector} is "${value}", which must be an easing keyword, cubic-bezier(), steps(), or linear().`,
  );
}

function assertElevation(value, name, selector, label, errors) {
  if (value === "none") return;
  if (/color-mix\(|oklch\(|var\(--/.test(value)) return;
  errors.push(
    `${label}: ${name} on ${selector} is "${value}", which must be a box-shadow using color-mix(), oklch(), or var().`,
  );
}

/** Parse `oklch(L C H)` or `oklch(L C H / alpha)`. L may be a percent or 0–1. `none` counts as 0. */
export function parseOklch(input) {
  const match = /^oklch\(\s*([\s\S]*?)\s*\)$/i.exec(String(input).trim());
  if (!match) return null;
  let body = match[1].trim();
  let alpha = "1";
  const slash = body.indexOf("/");
  if (slash !== -1) {
    alpha = body.slice(slash + 1).trim();
    body = body.slice(0, slash).trim();
  }
  const zero = (part) => (part.toLowerCase() === "none" ? "0" : part);
  const parts = body.split(/\s+/).map(zero);
  if (parts.length !== 3) return null;
  const l = parseLightness(parts[0]);
  const c = parseChroma(parts[1]);
  const h = parseHue(parts[2]);
  const a = parseAlpha(zero(alpha));
  if (l == null || c == null || h == null || a == null) return null;
  return { l, c, h, opaque: Math.abs(a - 1) < 1e-6 };
}

function parseLightness(token) {
  if (token.endsWith("%")) {
    const n = Number(token.slice(0, -1));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    return n / 100;
  }
  const n = Number(token);
  if (!Number.isFinite(n) || n < 0 || n > 1) return null;
  return n;
}

function parseChroma(token) {
  if (token.endsWith("%")) {
    const n = Number(token.slice(0, -1));
    if (!Number.isFinite(n) || n < 0) return null;
    return (n / 100) * 0.4;
  }
  const n = Number(token);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parseHue(token) {
  const match = /^(-?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/.exec(token);
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  switch (match[2]) {
    case "rad":
      return (n * 180) / Math.PI;
    case "grad":
      return n * 0.9;
    case "turn":
      return n * 360;
    default:
      return n;
  }
}

function parseAlpha(token) {
  if (token.endsWith("%")) {
    const n = Number(token.slice(0, -1));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    return n / 100;
  }
  const n = Number(token);
  if (!Number.isFinite(n) || n < 0 || n > 1) return null;
  return n;
}

/** WCAG relative luminance contrast. `oklch` values come from `parseOklch`. */
export function contrastRatio(a, b) {
  const ya = relativeLuminance(a);
  const yb = relativeLuminance(b);
  const hi = Math.max(ya, yb);
  const lo = Math.min(ya, yb);
  return (hi + 0.05) / (lo + 0.05);
}

function relativeLuminance(color) {
  const h = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(h);
  const b = color.c * Math.sin(h);
  const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.l - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = clamp(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function clamp(n) {
  return Math.min(1, Math.max(0, n));
}

function formatRatio(n) {
  return (Math.round(n * 100) / 100).toFixed(2);
}
