import { listComponents, resolveRegistry } from "../registry.js";

export async function listCommand(config, { stdout, cwd, registry }) {
  const source = resolveRegistry(registry ?? config?.registry, cwd);
  const items = await listComponents(source);
  const width = Math.max(...items.map((item) => item.name.length));
  const lines = [];
  for (const [kind, heading] of [["component", "Components"], ["screen", "Screens"]]) {
    const group = items.filter((item) => item.kind === kind);
    if (group.length === 0) continue;
    lines.push(`${heading} from ${source.label}:`, "");
    for (const item of group) {
      const deps = item.dependencies.length ? ` (needs ${item.dependencies.join(", ")})` : "";
      lines.push(`  ${item.name.padEnd(width)} ${item.title}: ${item.description}${deps}`);
    }
    lines.push("");
  }
  lines.push("Add one with `tesso add <name>`. A file that already differs is left alone unless you pass --force.");
  stdout.write(`${lines.join("\n")}\n`);
}
