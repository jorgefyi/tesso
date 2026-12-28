import fs from "node:fs";
import path from "node:path";
import { unifiedDiff } from "./diff.js";
import { fingerprint, isPastVersion } from "./history.js";
import { escapeRegExp } from "./names.js";
import { blank, editLines, toLf } from "./text.js";
import { findDependency, readToml } from "./toml.js";

/** The pieces `tesso add` and `tesso update` share: placing files, CSS, modules, and features. */

/** Write one component file, or say why not. */
export function placeFile(cwd, item, { target: label, content }, { force, diff }) {
  const next = normalize(content);
  const dest = path.join(cwd, label);
  if (!fs.existsSync(dest)) {
    const preview = diff ? unifiedDiff(label, "", next) : null;
    if (diff && !force) return { diff: preview, skipped: `would write ${label}` };
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, next);
    return { wrote: label, diff: preview };
  }
  const source = fs.readFileSync(dest, "utf8");
  const current = toLf(source);
  if (current === next) return { kept: `kept ${label}` };
  const preview = diff ? unifiedDiff(label, current, next) : null;
  if (!force) {
    return {
      diff: preview,
      skipped: `skipped ${label} (${skipReason(item, label, current)})`,
    };
  }
  fs.writeFileSync(dest, editLines(source, () => next));
  return { wrote: label, diff: preview };
}

export function placeCss(cwd, item, options) {
  const marker = item.css.marker;
  const { start, end, pattern } = cssSection(marker);
  const block = `${start}\n${toLf(item.css.content).trim()}\n${end}\n`;
  const label = item.css.target;
  const file = path.join(cwd, label);
  const source = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const current = toLf(source);
  const found = pattern.exec(current);
  const section = found?.[0];
  if (section?.trimEnd() === block.trimEnd()) return { kept: `kept ${label} section ${marker}` };
  let next;
  if (!current) next = block;
  else if (section) next = current.replace(pattern, () => block);
  else next = `${current.trimEnd()}\n\n${block}`;
  const preview = options.diff ? unifiedDiff(label, current, next) : null;
  if (section && !options.force) {
    return {
      diff: preview,
      skipped: `skipped ${label} section ${marker} (${skipReason(item, "css", found[1])})`,
    };
  }
  if (options.diff && !options.force) return { diff: preview, skipped: `would write ${label} (${marker})` };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, editLines(source, () => next));
  return { wrote: `${label} (${marker})`, diff: preview };
}

function cssSection(marker) {
  const start = `/* tesso:${marker} */`;
  const end = `/* /tesso:${marker} */`;
  return { start, end, pattern: new RegExp(`${escapeRegExp(start)}([\\s\\S]*?)${escapeRegExp(end)}\\n?`) };
}

function skipReason(item, key, current) {
  if (isPastVersion(item, key, current)) return `an older version you have not edited; run tesso update ${item.name}`;
  return "it differs from the registry; pass --force to overwrite";
}

/**
 * How the app's copy compares with the registry: "missing", "current", "old" for
 * an earlier version nobody edited, or "edited".
 */
export function fileState(cwd, item, { target, content }) {
  const file = path.join(cwd, target);
  if (!fs.existsSync(file)) return "missing";
  return compare(item, target, fs.readFileSync(file, "utf8"), content);
}

/** The same for the component's section in the stylesheet. */
export function cssState(cwd, item) {
  const file = path.join(cwd, item.css.target);
  const found = fs.existsSync(file) && cssSection(item.css.marker).pattern.exec(toLf(fs.readFileSync(file, "utf8")));
  return found ? compare(item, "css", found[1], item.css.content) : "missing";
}

function compare(item, key, current, next) {
  if (fingerprint(current) === fingerprint(next)) return "current";
  return isPastVersion(item, key, current) ? "old" : "edited";
}

function normalize(text) {
  const lf = toLf(text);
  return lf.endsWith("\n") ? lf : `${lf}\n`;
}

/** Declare the component's modules and, for `add`, import its types in the page module. */
export function ensureRust(cwd, item, { imports = true } = {}) {
  const notes = [];
  const modules = item.rustModules ?? [];
  if (modules.length === 0) return notes;
  const lib = path.join(cwd, "src/lib.rs");
  if (!fs.existsSync(lib)) {
    notes.push("no src/lib.rs: declare the new modules next to mod app");
    return notes;
  }
  const libSource = fs.readFileSync(lib, "utf8");
  let source = toLf(libSource);
  let changed = false;
  for (const rustModule of modules) {
    const declaration = `mod ${rustModule.module};`;
    if (new RegExp(`^\\s*(pub(\\([^)]*\\))?\\s+)?mod\\s+${rustModule.module}\\s*[;{]`, "m").test(source)) continue;
    source = source.endsWith("\n") ? `${source}${declaration}\n` : `${source}\n${declaration}\n`;
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(lib, editLines(libSource, () => source));
    notes.push("updated src/lib.rs");
  }
  if (!imports) return notes;
  const app = path.join(cwd, "src/app.rs");
  if (!fs.existsSync(app)) {
    const uses = modules.filter((rustModule) => rustModule.use).map((rustModule) => rustModule.use);
    if (uses.length) notes.push(`add to the page module: ${uses.join(" ")}`);
    return notes;
  }
  const appSource = fs.readFileSync(app, "utf8");
  const appNext = editLines(appSource, (text) =>
    modules.reduce((next, rustModule) => (rustModule.use ? insertUse(next, rustModule.use) : next), text),
  );
  if (appNext !== appSource) {
    fs.writeFileSync(app, appNext);
    notes.push("updated src/app.rs");
  }
  return notes;
}

const USE = /^(?:pub(?:\([^)]*\))?\s+)?use\s+([^;]+);[^\n]*(?:\n|$)/gm;

/** Add `use a::b;` after the last top-level import, unless the path is already imported. */
function insertUse(source, statement) {
  const code = blank(source, /\/\/[^\n]*|\/\*[\s\S]*?\*\//g);
  const uses = [...code.matchAll(USE)];
  const [path] = expandUse(statement.replace(/^use\s+|;\s*$/g, ""));
  if (uses.flatMap((match) => expandUse(match[1])).includes(path)) return source;
  // Inner docs and attributes must stay ahead of every item.
  const inner = /^\uFEFF?(?:\s*(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/|#!\[(?:[^\]"]|"[^"]*"|\[[^\]]*\])*\]))*?(?=\s*(?:\/\/\/|\/\*\*|#\[|\w|$))/;
  const last = uses.at(-1);
  let at = last ? last.index + last[0].length : inner.exec(source)?.[0].length ?? 0;
  if (!last && at > 0 && source[at] === "\n") at += 1;
  const before = source.slice(0, at);
  const gap = before && !before.endsWith("\n") && before !== "\uFEFF" ? "\n" : "";
  return `${before}${gap}${statement}\n${source.slice(at)}`;
}

/** `a::{b, c::d}` as `["a::b", "a::c::d"]`. */
function expandUse(tree) {
  const text = tree.replace(/\s+/g, " ").trim();
  const open = text.indexOf("{");
  if (open === -1) return [text];
  const parts = [];
  let depth = 0;
  let from = open + 1;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === "{") depth += 1;
    else if ((text[i] === "," || text[i] === "}") && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    } else if (text[i] === "}") depth -= 1;
  }
  const head = text.slice(0, open).trim();
  return parts.filter((part) => part.trim()).flatMap((part) => expandUse(head + part.trim()));
}

export function ensureCargoFeatures(cwd, item) {
  const features = item.cargo?.webSysFeatures ?? [];
  if (features.length === 0) return [];
  const file = path.join(cwd, "Cargo.toml");
  if (!fs.existsSync(file)) return [`no Cargo.toml: enable these web-sys features yourself: ${features.join(", ")}`];
  const source = fs.readFileSync(file, "utf8");
  let next;
  const lf = editLines(source, (text) => {
    next = ensureWebSysFeatures(text, features);
    return next ?? text;
  });
  if (next == null) {
    return [`could not edit web-sys in Cargo.toml. Enable these features yourself: ${features.join(", ")}`];
  }
  if (lf === source) return [];
  fs.writeFileSync(file, lf);
  return [`enabled web-sys features: ${features.join(", ")}`];
}

/** Cargo.toml text with the features enabled, or null when web-sys is declared in a form this cannot edit. */
function ensureWebSysFeatures(source, features) {
  const toml = readToml(source);
  const found = findDependency(toml, "web-sys");
  const list = (names) => names.map((name) => JSON.stringify(name)).join(", ");
  const splice = (start, end, text) => `${source.slice(0, start)}${text}${source.slice(end)}`;
  if (!found) {
    const line = `web-sys = { version = "0.3", features = [${list(features)}] }\n`;
    const deps = toml.tables.find((table) => table.name === "dependencies");
    if (!deps) return `${source.trimEnd()}\n\n[dependencies]\n${line}`;
    const body = source.slice(deps.start, deps.end).trimEnd();
    const at = deps.start + body.length;
    return splice(at, at, `${source[at - 1] === "\n" ? "" : "\n"}${line.trimEnd()}${at === source.length ? "\n" : ""}`);
  }
  if (found.kind === "other") return null;
  if (found.kind === "string") {
    return splice(found.start, found.end, `{ version = ${JSON.stringify(found.value)}, features = [${list(features)}] }`);
  }
  const array = /(?:^|[\s{,])features\s*=\s*\[([^\]]*)\]/.exec(found.value);
  if (array) {
    const enabled = new Set([...array[1].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]));
    const missing = features.filter((feature) => !enabled.has(feature));
    if (missing.length === 0) return source;
    // After the last entry, so a trailing comma or comment stays where it is.
    const from = found.start + array.index + array[0].length - 1 - array[1].length;
    const entries = array[1].replace(/[\s,]+$/, "");
    const at = from + entries.length;
    return splice(at, at, `${entries.trim() ? ", " : ""}${list(missing)}`);
  }
  if (found.kind === "table") return splice(found.start, found.start, `features = [${list(features)}]\n`);
  const body = found.value.slice(1, -1).trimEnd();
  const at = found.start + 1 + body.length;
  return splice(at, at, `${body.trim() ? ", " : " "}features = [${list(features)}]`);
}
