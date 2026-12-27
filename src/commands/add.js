import fs from "node:fs";
import path from "node:path";
import { readConfig } from "../config.js";
import { unifiedDiff } from "../diff.js";
import { rootCustomProperties } from "../css-tokens.js";
import { blank, editLines, toLf } from "../text.js";
import { findDependency, readToml } from "../toml.js";
import {
  assertCliVersion,
  assertFusorVersion,
  loadComponents,
  resolveRegistry,
  tokenIds,
} from "../registry.js";

const CSS_TARGET = "public/tesso.css";

function projectTokenIds(cwd, config) {
  const file = path.resolve(cwd, config.outFile);
  if (!fs.existsSync(file)) return [];
  const names = rootCustomProperties(fs.readFileSync(file, "utf8"));
  const prefix = config.prefix ? `${config.prefix}-` : "";
  return names.map((name) => (prefix && name.startsWith(prefix) ? name.slice(prefix.length) : name));
}

export async function addCommand(cwd, names, { stdout, stderr, force, diff, registry }) {
  if (names.length === 0) throw new Error("Name at least one component. Run `tesso list` to see them.");
  const config = readConfig(cwd, { warn: (message) => stderr?.write(`${message}\n`) });
  const source = resolveRegistry(registry ?? config.registry, cwd);
  const items = await loadComponents(source, names);
  assertCliVersion(items);
  const cargoFile = path.join(cwd, "Cargo.toml");
  if (fs.existsSync(cargoFile)) assertFusorVersion(fs.readFileSync(cargoFile, "utf8"), items);

  const ids = new Set(projectTokenIds(cwd, config));
  const missing = [];
  for (const item of items) {
    for (const token of tokenIds(item)) {
      if (!ids.has(token)) missing.push(`${item.name} needs ${token}`);
    }
  }
  if (missing.length) {
    throw new Error(`Token set is missing tokens these components use:\n${missing.map((line) => `  ${line}`).join("\n")}`);
  }

  const written = [];
  const skipped = [];
  const kept = [];
  const notes = [];
  const diffs = [];

  for (const item of items) {
    for (const file of item.files) {
      const result = placeFile(cwd, file.target, ensureNewline(toLf(file.content)), { force, diff });
      collect(result, { written, skipped, kept, diffs });
    }
    if (item.css) collect(placeCss(cwd, item, { force, diff }), { written, skipped, kept, diffs });
    if (!diff || force) {
      notes.push(...ensureRust(cwd, item));
      notes.push(...ensureCargoFeatures(cwd, item));
    }
  }
  if (!diff || force) notes.push(...ensureStylesheetLink(cwd));

  const lines = [`tesso add ${names.join(" ")}`, `  registry ${source.label}`];
  if (written.length) lines.push(`  wrote ${written.join(", ")}`);
  for (const note of notes) lines.push(`  ${note}`);
  for (const note of kept) lines.push(`  ${note}`);
  for (const note of skipped) lines.push(`  ${note}`);
  if (diffs.length) {
    lines.push("");
    lines.push(diffs.join("\n"));
  }
  lines.push("");
  lines.push("Wire the pieces that were written:");
  lines.push('  <link rel="stylesheet" href="/tesso.css" />');
  lines.push('  <Button on_press="{{ state.save.clone() }}">Save</Button>');
  lines.push("  variant defaults to primary and size defaults to md.");
  lines.push('  <Card title="Title" description="Supporting text."><template slot="footer">Footer</template></Card>');
  lines.push('  <Dialog open="{{ state.dialog_open.clone() }}" title="Title" description="What this dialog does."><template slot="footer">Actions</template></Dialog>');
  lines.push("");
  lines.push("Import each component in the Rust module that owns the template (`use crate::button::Button`),");
  lines.push("and declare `mod button;` in src/lib.rs. `add` inserts those lines when the files are already there.");
  lines.push("Dialog traps focus while it is open. See examples/counter-themed for a working page.");
  stdout.write(`${lines.join("\n")}\n`);
}

function collect(result, buckets) {
  if (!result) return;
  if (result.wrote) buckets.written.push(result.wrote);
  if (result.skipped) buckets.skipped.push(result.skipped);
  if (result.kept) buckets.kept.push(result.kept);
  if (result.diff) buckets.diffs.push(result.diff);
}

function placeFile(cwd, label, next, { force, diff }) {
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
      skipped: `skipped ${label} (it differs from the registry; pass --force to overwrite)`,
    };
  }
  fs.writeFileSync(dest, editLines(source, () => next));
  return { wrote: label, diff: preview };
}

function placeCss(cwd, item, options) {
  const marker = item.css.marker;
  const start = `/* tesso:${marker} */`;
  const end = `/* /tesso:${marker} */`;
  const block = `${start}\n${toLf(item.css.content).trim()}\n${end}\n`;
  const label = item.css.target || CSS_TARGET;
  const file = path.join(cwd, label);
  const source = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const current = toLf(source);
  const pattern = new RegExp(`${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}\\n?`);
  const section = pattern.exec(current)?.[0];
  if (section?.trimEnd() === block.trimEnd()) return { kept: `kept ${label} section ${marker}` };
  let next;
  if (!current) next = block;
  else if (section) next = current.replace(pattern, () => block);
  else next = `${current.trimEnd()}\n\n${block}`;
  const preview = options.diff ? unifiedDiff(label, current, next) : null;
  if (section && !options.force) {
    return {
      diff: preview,
      skipped: `skipped ${label} section ${marker} (it differs from the registry; pass --force to overwrite)`,
    };
  }
  if (options.diff && !options.force) return { diff: preview, skipped: `would write ${label} (${marker})` };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, editLines(source, () => next));
  return { wrote: `${label} (${marker})`, diff: preview };
}

function ensureNewline(text) {
  return text.endsWith("\n") ? text : `${text}\n`;
}

function ensureRust(cwd, item) {
  const notes = [];
  const modules = item.rustModules ?? [];
  if (modules.length === 0) return notes;
  const lib = path.join(cwd, "src/lib.rs");
  if (!fs.existsSync(lib)) {
    notes.push("no src/lib.rs — declare the new modules next to mod app");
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

function ensureCargoFeatures(cwd, item) {
  const features = item.cargo?.webSysFeatures ?? [];
  if (features.length === 0) return [];
  const file = path.join(cwd, "Cargo.toml");
  if (!fs.existsSync(file)) return ["no Cargo.toml — add web-sys with the HtmlDialogElement feature for Dialog"];
  const source = fs.readFileSync(file, "utf8");
  let next;
  const lf = editLines(source, (text) => {
    next = ensureWebSysFeatures(text, features);
    return next ?? text;
  });
  if (next == null) {
    return [`could not edit web-sys in Cargo.toml — enable these features yourself: ${features.join(", ")}`];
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

function ensureStylesheetLink(cwd) {
  const manual = 'add <link rel="stylesheet" href="/tesso.css" /> to the document head';
  const file = ["web/index.html", "index.html"]
    .map((relative) => path.join(cwd, relative))
    .find((candidate) => fs.existsSync(candidate));
  if (!file) return [manual];
  const source = fs.readFileSync(file, "utf8");
  const html = blank(source, /<!--[\s\S]*?-->/g);
  if (/href\s*=\s*["']\/tesso\.css["']/.test(html)) return [];
  const link = '<link rel="stylesheet" href="/tesso.css" />';
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const tokens = /([ \t]*)<link\b[^>]*href\s*=\s*["']\/tokens\.css["'][^>]*>/i.exec(html);
  const head = html.search(/[ \t]*<\/head>/i);
  if (!tokens && head === -1) return [manual];
  const ownLine = (index) => index === 0 || source[index - 1] === "\n";
  const at = tokens ? tokens.index + tokens[0].length : head;
  let insert = link;
  if (tokens && ownLine(tokens.index)) insert = `${newline}${tokens[1]}${link}`;
  else if (!tokens && ownLine(head)) insert = `    ${link}${newline}`;
  fs.writeFileSync(file, `${source.slice(0, at)}${insert}${source.slice(at)}`);
  return [`linked /tesso.css from ${path.relative(cwd, file)}`];
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
