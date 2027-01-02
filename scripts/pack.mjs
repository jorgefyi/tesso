/**
 * Refresh file contents, CSS, and cssVariables in registry/*.json from their sources:
 * registry/_wave1, _wave2, and _screens, or the site's own copies for button, card, and dialog.
 * live.rs, which several components ship, comes from registry/_shared.
 * Every version's fingerprint stays in `history`, so `tesso update` knows an old copy from an edited one.
 * A shared file's history covers every component that ships it.
 * Everything else in the JSON (title, description, targets, ...) is edited by hand.
 */
import fs from "node:fs";
import path from "node:path";
import { fingerprint } from "../src/history.js";
import { TOKEN_IDS } from "../src/tokens-css.js";

const root = path.resolve(import.meta.dirname, "..");
const registry = path.join(root, "registry");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8").replace(/\r\n/g, "\n");

/** Variables read by a `var()` that has no fallback. Sorted, unique. */
export function requiredCssVariables(css) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...new Set([...code.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((match) => match[1]))].sort();
}

/** Every fingerprint any component recorded for a target. */
const sharedHistory = (target) => registryFiles().flatMap((file) => JSON.parse(read("registry", file)).history?.[target] ?? []);

/** The JSON text for one registry file, rebuilt from its sources. */
export function pack(file) {
  const item = JSON.parse(read("registry", file));
  const { name } = item;
  const wave = ["_wave1", "_wave2", "_screens"].find((dir) => fs.existsSync(path.join(registry, dir, name)));
  const isShared = (key) => fs.existsSync(path.join(registry, "_shared", path.basename(key)));
  for (const entry of item.files) {
    const base = path.basename(entry.target);
    if (isShared(entry.target)) entry.content = read("registry", "_shared", base);
    else entry.content = wave ? read("registry", wave, name, base) : read("site", entry.target);
  }
  item.css.content = wave
    ? read("registry", wave, name, `${name}.css`)
    : `${read("site/public/tesso.css").split(`/* tesso:${name} */\n`)[1].split(`/* /tesso:${name} */`)[0].trim()}\n`;
  // Variables that are not tokens are the component's own.
  item.cssVariables = requiredCssVariables(item.css.content).filter((id) => TOKEN_IDS.includes(id.slice(2)));
  const head = path.join(registry, wave ?? "", name, `${name}.head.html`);
  if (fs.existsSync(head)) item.head.content = read(path.relative(root, head));
  item.history ??= {};
  for (const [key, text] of [...item.files.map(({ target, content }) => [target, content]), ["css", item.css.content]]) {
    item.history[key] = [...new Set([...(item.history[key] ?? []), ...(isShared(key) ? sharedHistory(key) : []), fingerprint(text)])];
  }
  return `${JSON.stringify(item, null, 2)}\n`;
}

export const registryFiles = () => fs.readdirSync(registry).filter((name) => name.endsWith(".json"));

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  for (const file of registryFiles()) fs.writeFileSync(path.join(registry, file), pack(file));
}
