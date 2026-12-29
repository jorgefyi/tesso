import fs from "node:fs";
import path from "node:path";
import { readConfig } from "../config.js";
import { inspectHead } from "../head.js";
import { SHARED_TARGETS, cssState, expandUse, fileState, installedComponents, removeCss } from "../install.js";
import { escapeRegExp } from "../names.js";
import { listComponents, loadComponents, resolveRegistry } from "../registry.js";
import { blank, editLines } from "../text.js";

const LIB = "src/lib.rs";
const APP = "src/app.rs";

/** Delete components, unless something still uses them or the user edited them. */
export async function removeCommand(cwd, names, { stdout, force, registry }) {
  if (names.length === 0) throw new Error("Name at least one component to remove.");
  const config = readConfig(cwd);
  const source = resolveRegistry(registry ?? config.registry, cwd);
  const installed = installedComponents(cwd);
  const targets = [...new Set(names)];
  const absent = targets.filter((name) => !installed.includes(name));
  if (absent.length) throw new Error(`Not in this app: ${absent.join(", ")}.`);

  const known = new Set((await listComponents(source)).map((item) => item.name));
  const unknown = targets.filter((name) => !known.has(name));
  if (unknown.length) throw new Error(`Not in this registry: ${unknown.join(", ")}. Pass --registry with the one you added it from.`);
  const items = (await loadComponents(source, installed.filter((name) => known.has(name)))).filter((item) => installed.includes(item.name));
  const removed = items.filter((item) => targets.includes(item.name));
  const remaining = items.filter((item) => !targets.includes(item.name));

  const rust = readTree(cwd, "src", ".rs");
  const pages = readTree(cwd, "web", ".html");
  const { files, kept } = planFiles(removed, remaining, rust);

  if (!force) {
    const problems = [
      ...dependents(removed, remaining),
      ...usages(removed, files, rust, pages),
      ...edits(cwd, removed, files),
    ];
    if (problems.length) {
      throw new Error(`Nothing was removed.\n${problems.map((line) => `  ${line}`).join("\n")}\nPass --force to remove anyway.`);
    }
  }

  const deleted = [...files].filter((target) => fs.existsSync(path.join(cwd, target)));
  for (const target of deleted) fs.rmSync(path.join(cwd, target));
  const sections = removed.filter((item) => item.css && removeCss(cwd, item)).map((item) => `${item.css.target} (${item.css.marker})`);

  const modules = removed.flatMap((item) => item.rustModules ?? []).filter(({ module }) => deleted.includes(moduleFile(module)));
  const lines = [`tesso remove ${targets.join(" ")}`, `  removed ${[...deleted, ...sections].join(", ")}`];
  if (editFile(cwd, LIB, (text) => modules.reduce((next, { module }) => next.replace(declaration(module), ""), text))) {
    lines.push(`  updated ${LIB}`);
  }
  if (editFile(cwd, APP, (text) => modules.reduce((next, { use }) => (use ? next.replace(statement(use), "") : next), text))) {
    lines.push(`  updated ${APP}`);
  }
  for (const target of kept) lines.push(`  kept ${target} (still used)`);
  for (const label of [LIB, APP]) {
    const file = path.join(cwd, label);
    if (!fs.existsSync(file)) continue;
    const used = modulesUsed(label, fs.readFileSync(file, "utf8"));
    const left = [...new Set(modules.map(({ module }) => module))].filter((module) => used.has(module));
    if (left.length) lines.push(`  ${label} still refers to ${left.join(", ")}. Edit it by hand`);
  }
  const features = [...new Set(removed.flatMap((item) => item.cargo?.webSysFeatures ?? []))];
  if (features.length && fs.existsSync(path.join(cwd, "Cargo.toml"))) {
    lines.push(`  left these web-sys features in Cargo.toml, in case other code uses them: ${features.join(", ")}`);
  }
  const page = inspectHead(cwd);
  for (const item of removed) {
    if (item.head && page?.has(item)) lines.push(`  left the ${item.name} script in the head of ${page.label}`);
  }
  stdout.write(`${lines.join("\n")}\n`);
}

const moduleFile = (module) => `src/${module}.rs`;

/** Which of the removed components' files can go, and which shared ones something else still needs. */
function planFiles(removed, remaining, rust) {
  const shipped = new Set(remaining.flatMap((item) => item.files.map((file) => file.target)));
  const files = new Set(removed.flatMap((item) => item.files.map((file) => file.target)));
  const kept = new Set();
  const keep = (target) => {
    files.delete(target);
    kept.add(target);
  };
  for (const target of [...files]) if (shipped.has(target)) keep(target);
  // A kept shared file can need another one (control.rs reads live.rs), so repeat until nothing changes.
  for (let before = -1; before !== kept.size; ) {
    before = kept.size;
    const used = new Set([...rust].filter(([label]) => !files.has(label)).flatMap(([label, text]) => [...modulesUsed(label, text)]));
    for (const target of [...files]) {
      if (SHARED_TARGETS.has(target) && used.has(path.posix.basename(target, ".rs"))) keep(target);
    }
  }
  return { files, kept };
}

function dependents(removed, remaining) {
  return removed.flatMap(({ name }) => {
    const by = remaining.filter((item) => item.dependencies.includes(name)).map((item) => item.name);
    return by.length ? [`${name} is needed by ${by.join(", ")}`] : [];
  });
}

/** Templates with the component's tags, and Rust files that name its modules. */
function usages(removed, files, rust, pages) {
  return removed.flatMap((item) => {
    const modules = (item.rustModules ?? []).filter(({ module }) => files.has(moduleFile(module)) && !SHARED_TARGETS.has(moduleFile(module)));
    const types = modules.flatMap(({ use }) => (use ? typeNames(use) : []));
    const tag = types.length ? new RegExp(`<(?:${types.map(escapeRegExp).join("|")})(?![\\w-])`) : null;
    const used = [];
    for (const [label, text] of pages) {
      if (files.has(label)) continue;
      const html = blank(text, /<!--[\s\S]*?-->/g);
      if (tag?.test(html) || modules.some(({ module }) => new RegExp(`\\bcrate::${module}\\b`).test(html))) used.push(label);
    }
    for (const [label, text] of rust) {
      if (files.has(label)) continue;
      if (label === LIB || label === APP) {
        if (bodyUses(text, modules, types)) used.push(label);
        continue;
      }
      const names = modulesUsed(label, text);
      if (modules.some(({ module }) => names.has(module))) used.push(label);
    }
    return used.length ? [`${item.name} is still used in ${used.join(", ")}`] : [];
  });
}

function edits(cwd, removed, files) {
  const problems = [...files]
    .filter((target) => {
      const states = removed.flatMap((item) => item.files.filter((file) => file.target === target).map((file) => fileState(cwd, item, file)));
      return states.every((state) => state === "edited");
    })
    .map((target) => `you edited ${target}`);
  for (const item of removed) {
    if (item.css && cssState(cwd, item) === "edited") problems.push(`you edited the ${item.name} styles in ${item.css.target}`);
  }
  return problems;
}

/** `use crate::a::{B, C};` as `["B", "C"]`. */
function typeNames(use) {
  return expandUse(use.replace(/^use\s+|;\s*$/g, "")).map((name) => name.split("::").at(-1).trim());
}

/**
 * Whether the code of lib.rs or app.rs names a component. Its `use` and `mod` lines
 * do not count, because `add` writes those and `remove` takes them out.
 */
function bodyUses(source, modules, types) {
  const body = source
    .replace(TOKENS, (match) => (match.startsWith("/") ? " " : '""'))
    .replace(/^[ \t]*(?:pub(?:\([^)]*\))?\s+)?(?:use\s+[^;]+|mod\s+\w+\s*);/gm, "");
  // After another path, as in `Route::Table`, the same name is something else.
  const start = "(?:\\b(?:crate|self|super)\\s*::\\s*|(?<!::\\s*)\\b)";
  const names = [...types.map((type) => `${escapeRegExp(type)}\\b`), ...modules.map(({ module }) => `${module}\\s*::`)];
  return names.length > 0 && new RegExp(`${start}(?:${names.join("|")})`).test(body);
}

/** Rust strings, characters, and comments. Strings are matched so that "/*" or "//" inside one does not start a comment. */
const TOKENS = /r(#*)"[\s\S]*?"\1|"(?:\\[\s\S]|[^"\\])*"|'(?:\\.|[^'\\])'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

/** The app's top-level modules a Rust file names, also in groups such as `use crate::{button::Button, card::Card}`. */
function modulesUsed(label, source) {
  const code = source.replace(TOKENS, (match) => (match.startsWith("/") ? " " : match));
  const used = new Set();
  // The crate root names its modules directly. In src/*.rs, `super` is the root too.
  if (label === LIB) for (const match of code.matchAll(/\b([a-z_]\w*)\s*::/g)) used.add(match[1]);
  const root = /^src\/[^/]+$/.test(label) ? "(?:crate|super)" : "crate";
  for (const match of code.matchAll(new RegExp(`\\b${root}\\s*::\\s*(?:(\\w+)|\\{)`, "g"))) {
    if (match[1]) {
      used.add(match[1]);
      continue;
    }
    const open = match.index + match[0].length - 1;
    for (const name of expandUse(`crate::${group(code, open)}`)) used.add(/^crate::\s*(\w+)/.exec(name)?.[1]);
  }
  return used;
}

/** The text from an opening brace to the one that closes it. */
function group(code, open) {
  let depth = 0;
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === "{") depth += 1;
    else if (code[i] === "}" && --depth === 0) return code.slice(open, i + 1);
  }
  return code.slice(open);
}

/** The line that declares a module, with the attributes and docs above it. */
const declaration = (module) =>
  new RegExp(`(?:^[ \\t]*(?:#\\[[^\\n]*\\]|///[^\\n]*)[ \\t]*\\n)*^[ \\t]*(?:pub(?:\\([^)\\n]*\\))?[ \\t]+)?mod[ \\t]+${module}[ \\t]*;[ \\t]*(?://[^\\n]*)?(?:\\n|$)`, "m");

const statement = (use) => new RegExp(`^[ \\t]*${escapeRegExp(use.trim())}[ \\t]*(?://[^\\n]*)?(?:\\n|$)`, "m");

function editFile(cwd, label, edit) {
  const file = path.join(cwd, label);
  if (!fs.existsSync(file)) return false;
  const source = fs.readFileSync(file, "utf8");
  const next = editLines(source, edit);
  if (next === source) return false;
  fs.writeFileSync(file, next);
  return true;
}

/** Every file with the extension under a folder: `[["src/app.rs", text], ...]`. */
function readTree(cwd, folder, extension) {
  const dir = path.join(cwd, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
    .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name))
    .sort()
    .map((file) => [path.relative(cwd, file).split(path.sep).join("/"), fs.readFileSync(file, "utf8")]);
}
