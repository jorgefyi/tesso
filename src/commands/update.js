import fs from "node:fs";
import path from "node:path";
import { readConfig } from "../config.js";
import { cssState, ensureCargoFeatures, ensureRust, fileState, placeCss, placeFile } from "../install.js";
import { assertInstallable, listComponents, loadComponents, resolveRegistry } from "../registry.js";
import { collect } from "./add.js";

const CHANGELOG = "https://github.com/jorgefyi/tesso/blob/main/CHANGELOG.md";

/** Bring copied components up to date without touching anything the user edited. */
export async function updateCommand(cwd, names, { stdout, diff, registry }) {
  const config = readConfig(cwd);
  const source = resolveRegistry(registry ?? config.registry, cwd);
  const installed = installedComponents(cwd);
  const absent = names.filter((name) => !installed.includes(name));
  if (absent.length) throw new Error(`Not in this app: ${absent.join(", ")}. Run \`tesso add\` first.`);
  if (installed.length === 0) throw new Error("No Tesso components found in public/tesso.css. Run `tesso add` first.");

  const lines = [["tesso update", ...names].join(" "), `  registry ${source.label}`];
  let wanted = names;
  if (names.length === 0) {
    const known = new Set((await listComponents(source)).map((item) => item.name));
    wanted = installed.filter((name) => known.has(name));
    for (const name of installed) if (!known.has(name)) lines.push(`  kept ${name} (not in this registry)`);
  }
  const items = await loadComponents(source, wanted);
  assertInstallable(cwd, config, items);

  const out = { written: [], skipped: [], kept: [], diffs: [] };
  const options = diff ? { diff: true } : { force: true };
  const current = [];
  const updated = [];
  const edited = [];
  const cargo = [];
  const notes = [];
  // Decide first: components share files, so writing one changes what the next one finds.
  const plans = items.map((item) => ({
    item,
    files: item.files.map((file) => ({ file, state: fileState(cwd, item, file) })),
    css: item.css ? cssState(cwd, item) : "current",
  }));
  const would = [];
  const placed = new Set();
  for (const { item, files, css } of plans) {
    const changed = files.filter(({ state }) => state === "edited").map(({ file }) => file.target);
    if (changed.length) {
      // The HTML, Rust, and CSS of one version belong together.
      edited.push({ item, what: changed.join(", ") });
      continue;
    }
    if (css !== "missing" && files.every(({ state }) => state === "missing")) {
      lines.push(`  kept ${item.name} (its files are not where tesso add put them)`);
      continue;
    }
    const stale = files.filter(({ state }) => state !== "current");
    if (css === "edited") edited.push({ item, what: `its styles in ${item.css.target}` });
    if (stale.length === 0 && (css === "current" || css === "edited")) {
      if (css === "current") current.push(item.name);
      continue;
    }
    // Named even when its only old file is a shared one that another component already placed.
    updated.push(item.name);
    for (const { file } of stale) {
      if (placed.has(file.target)) continue;
      placed.add(file.target);
      collect(placeFile(cwd, item, file, options), out);
      if (diff) would.push(file.target);
    }
    if (item.css && (css === "old" || css === "missing")) {
      collect(placeCss(cwd, item, options), out);
      if (diff) would.push(`${item.css.target} (${item.css.marker})`);
    }
    if (diff) continue;
    notes.push(...ensureRust(cwd, item, { imports: false }));
    cargo.push(...ensureCargoFeatures(cwd, item));
  }

  if (updated.length) {
    lines.push(`  ${diff ? "would update" : "updated"}: ${updated.join(", ")}`);
    lines.push(`  ${diff ? "would write" : "wrote"} ${(diff ? would : out.written).join(", ")}`);
  }
  for (const note of new Set([...notes, ...cargo])) lines.push(`  ${note}`);
  if (current.length) lines.push(`  up to date: ${current.join(", ")}`);
  for (const { item, what } of edited) {
    lines.push(`  kept ${item.name} (${item.history ? "you edited" : "differs from the registry:"} ${what})`);
  }
  if (edited.length) {
    lines.push("", "Compare an edited component, then copy over what you want:");
    lines.push(`  tesso add ${edited[0].item.name} --diff`);
  }
  if (out.diffs.length) lines.push("", out.diffs.join("\n"));
  if (out.written.length) {
    const commands = cargo.length ? "`fusor install`, then `fusor check`" : "`fusor check`";
    lines.push("", `Inputs can change between versions. Run ${commands}. If it fails, see ${CHANGELOG}`);
  }
  stdout.write(`${lines.join("\n")}\n`);
}

/** Every component `tesso add` has put in the stylesheet, in order. */
function installedComponents(cwd) {
  const file = path.join(cwd, "public/tesso.css");
  if (!fs.existsSync(file)) return [];
  return [...new Set([...fs.readFileSync(file, "utf8").matchAll(/\/\* tesso:([a-z][a-z0-9-]*) \*\//g)].map((match) => match[1]))];
}
