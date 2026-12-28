import { readConfig } from "../config.js";
import { DEFAULT_REGISTRY } from "../constants.js";
import { addToHead, linkComponentStyles } from "../head.js";
import { ensureCargoFeatures, ensureRust, placeCss, placeFile } from "../install.js";
import { assertInstallable, loadComponents, resolveRegistry } from "../registry.js";

export async function addCommand(cwd, names, { stdout, force, diff, registry }) {
  if (names.length === 0) throw new Error("Name at least one component. Run `tesso list` to see them.");
  const config = readConfig(cwd);
  const source = resolveRegistry(registry ?? config.registry, cwd);
  const items = await loadComponents(source, names);
  assertInstallable(cwd, config, items);

  const written = [];
  const skipped = [];
  const kept = [];
  const notes = [];
  const diffs = [];
  let cargo = [];

  for (const item of items) {
    for (const file of item.files) {
      const result = placeFile(cwd, item, file, { force, diff });
      collect(result, { written, skipped, kept, diffs });
    }
    if (item.css) collect(placeCss(cwd, item, { force, diff }), { written, skipped, kept, diffs });
    if (!diff || force) {
      notes.push(...ensureRust(cwd, item));
      cargo = cargo.concat(ensureCargoFeatures(cwd, item));
      notes.push(...addToHead(cwd, item));
    }
  }
  notes.push(...cargo);
  if (!diff || force) notes.push(...linkComponentStyles(cwd));

  const lines = [`tesso add ${names.join(" ")}`, `  registry ${source.label}`];
  if (written.length) lines.push(`  wrote ${written.join(", ")}`);
  for (const note of new Set(notes)) lines.push(`  ${note}`);
  for (const note of new Set(kept)) lines.push(`  ${note}`);
  for (const note of skipped) lines.push(`  ${note}`);
  if (diffs.length) {
    lines.push("");
    lines.push(diffs.join("\n"));
  }
  // Another registry's components have no page on the site.
  if (source.href === DEFAULT_REGISTRY && (!diff || force)) {
    lines.push("", "How to use:");
    for (const name of new Set(names)) lines.push(`  https://tesso.fyi/docs/${name}`);
  }
  if (cargo.length) {
    lines.push("");
    lines.push("Dependencies changed. Run `fusor install` before `fusor dev` or `fusor build`.");
  }
  stdout.write(`${lines.join("\n")}\n`);
}

export function collect(result, buckets) {
  if (result.wrote) buckets.written.push(result.wrote);
  if (result.skipped) buckets.skipped.push(result.skipped);
  if (result.kept) buckets.kept.push(result.kept);
  if (result.diff) buckets.diffs.push(result.diff);
}
