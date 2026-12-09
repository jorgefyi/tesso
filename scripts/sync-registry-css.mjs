/**
 * Sync button/card/dialog CSS blocks from site/public/tesso.css into registry JSON,
 * and refresh cssVariables from var(--*) usage. Wave 1 is packed separately.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOKEN_IDS } from "../src/tokens-css.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tessoCss = fs.readFileSync(path.join(root, "site/public/tesso.css"), "utf8").replace(/\r\n/g, "\n");

function extract(marker) {
  const start = `/* tesso:${marker} */\n`;
  const end = `\n/* /tesso:${marker} */`;
  const i = tessoCss.indexOf(start);
  const j = tessoCss.indexOf(end, i);
  if (i === -1 || j === -1) throw new Error(`missing block ${marker}`);
  return tessoCss.slice(i + start.length, j).trim() + "\n";
}

function varsFromCss(css) {
  const found = new Set();
  for (const match of css.matchAll(/var\((--[A-Za-z0-9-]+)/g)) {
    const name = match[1];
    const id = name.slice(2);
    if (TOKEN_IDS.includes(id)) found.add(name);
  }
  return [...found].sort();
}

for (const name of ["button", "card", "dialog"]) {
  const file = path.join(root, "registry", `${name}.json`);
  const item = JSON.parse(fs.readFileSync(file, "utf8"));
  item.css.content = extract(name);
  item.cssVariables = varsFromCss(item.css.content);
  fs.writeFileSync(file, `${JSON.stringify(item, null, 2)}\n`);
  console.log(name, "cssVariables", item.cssVariables.length);
}
