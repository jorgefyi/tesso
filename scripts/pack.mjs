/**
 * Refresh file contents, CSS, and cssVariables in registry/*.json from their sources:
 * registry/_wave1 and _wave2, or the site's own copies for button, card, and dialog.
 * live.rs, which several components ship, comes from registry/_shared.
 * Everything else in the JSON (title, description, targets, ...) is edited by hand.
 */
import fs from "node:fs";
import path from "node:path";
import { TOKEN_IDS } from "../src/tokens-css.js";

const root = path.resolve(import.meta.dirname, "..");
const registry = path.join(root, "registry");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8").replace(/\r\n/g, "\n");

/** The JSON text for one registry file, rebuilt from its sources. */
export function pack(file) {
  const item = JSON.parse(read("registry", file));
  const { name } = item;
  const wave = ["_wave1", "_wave2"].find((dir) => fs.existsSync(path.join(registry, dir, name)));
  for (const entry of item.files) {
    const base = path.basename(entry.target);
    if (fs.existsSync(path.join(registry, "_shared", base))) entry.content = read("registry", "_shared", base);
    else entry.content = wave ? read("registry", wave, name, base) : read("site", entry.target);
  }
  item.css.content = wave
    ? read("registry", wave, name, `${name}.css`)
    : `${read("site/public/tesso.css").split(`/* tesso:${name} */\n`)[1].split(`/* /tesso:${name} */`)[0].trim()}\n`;
  const used = new Set(item.css.content.match(/(?<=var\()--[A-Za-z0-9-]+/g));
  item.cssVariables = [...used].filter((id) => TOKEN_IDS.includes(id.slice(2))).sort();
  return `${JSON.stringify(item, null, 2)}\n`;
}

export const registryFiles = () => fs.readdirSync(registry).filter((name) => name.endsWith(".json"));

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  for (const file of registryFiles()) fs.writeFileSync(path.join(registry, file), pack(file));
}
