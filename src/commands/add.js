import { stylesheetLink } from "../cargo.js";
import { readConfig } from "../config.js";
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
  for (const note of notes) lines.push(`  ${note}`);
  for (const note of kept) lines.push(`  ${note}`);
  for (const note of skipped) lines.push(`  ${note}`);
  if (diffs.length) {
    lines.push("");
    lines.push(diffs.join("\n"));
  }
  lines.push("");
  lines.push("Wire the pieces that were written:");
  lines.push(`  ${stylesheetLink(cwd, "tesso.css")}`);
  lines.push('  <Button on_press="{{ state.save.clone() }}">Save</Button>');
  lines.push("  variant defaults to primary and size defaults to md.");
  lines.push('  <Card title="Title" description="Supporting text."><template slot="footer">Footer</template></Card>');
  lines.push('  <Dialog open="{{ state.dialog_open.clone() }}" title="Title" description="What this dialog does."><template slot="footer">Actions</template></Dialog>');
  lines.push("");
  lines.push("Import each component in the Rust module that owns the template (`use crate::button::Button`),");
  lines.push("and declare `mod button;` in src/lib.rs. `add` inserts those lines when the files are already there.");
  lines.push("Dialog traps focus while it is open. See examples/counter-themed for a working page.");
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
