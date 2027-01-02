import fs from "node:fs";
import path from "node:path";
import { readFusorTailwind } from "./cargo.js";
import { declarationNames, ruleBlocks, stripComments } from "./css-tokens.js";
import { inspectHead } from "./head.js";
import { editLines } from "./text.js";

/**
 * App styles that win over component styles by accident. Component CSS sits in `@layer components`,
 * and any rule outside a layer beats it, even a bare `button { padding: 1rem }`.
 */

/** The rule in the page `fusor new` writes. */
const STARTER_BUTTON = /^button \{ font: inherit; cursor: pointer; padding: \.5rem 1rem; \}$/m;

/** Rules outside a layer that style bare elements of these components: `{ label, element, properties, names }`. */
export function findOverrides(cwd, items) {
  // Most resets set box-sizing on everything, and components expect border-box.
  const used = items.filter((item) => item.css).map((item) => ({ name: item.name, tags: tagsIn(item), properties: propertiesIn(item.css.content).filter((name) => name !== "box-sizing") }));
  if (used.length === 0) return [];
  const found = [];
  for (const { label, css } of appStyles(cwd)) {
    const byElement = new Map();
    for (const { prelude, body } of ruleBlocks(stripComments(css), /^@(?:media|supports|container)\b/)) {
      for (const element of bareElements(prelude)) {
        byElement.set(element, new Set([...(byElement.get(element) ?? []), ...declarationNames(body)]));
      }
    }
    for (const [element, set] of byElement) {
      const hit = used
        .filter(({ tags }) => element === "*" || tags.has(element))
        .map(({ name, properties }) => ({ name, properties: [...set].filter((property) => properties.some((own) => overlaps(property, own))) }))
        .filter(({ properties }) => properties.length > 0);
      if (hit.length === 0) continue;
      found.push({ label, element, properties: [...new Set(hit.flatMap(({ properties }) => properties))], names: hit.map(({ name }) => name) });
    }
  }
  return found;
}

export function describeOverride({ label, element, properties, names }) {
  const where = element === "*" ? "every element" : `every <${element}>`;
  return `${label} sets ${properties.join(", ")} on ${where}, which overrides ${names.join(", ")}. Move that rule into @layer base { }.`;
}

/** Put the starter page's button rule in the base layer, where it still styles plain buttons. */
export function layerStarterButton(cwd, items, { dryRun = false } = {}) {
  const label = "public/app.css";
  const file = path.join(cwd, label);
  if (!items.some((item) => tagsIn(item).has("button")) || !appStyles(cwd).some((style) => style.label === label)) return [];
  const source = fs.readFileSync(file, "utf8");
  const next = editLines(source, (css) => css.replace(STARTER_BUTTON, (rule) => `@layer base { ${rule} }`));
  if (next === source) return [];
  if (!dryRun) fs.writeFileSync(file, next);
  return [`${dryRun ? "would move" : "moved"} the button rule in ${label} into @layer base, so it does not override components`];
}

/** The app's own CSS: stylesheets the page links from public/, its <style> blocks, and the Tailwind file. */
function appStyles(cwd) {
  const page = inspectHead(cwd);
  const styles = (page?.inline ?? []).map((css) => ({ label: page.label, css }));
  const labels = (page?.stylesheets ?? [])
    .filter((href) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href))
    .map((href) => path.posix.join("public", path.posix.join("/", href.replace(/[?#].*$/s, ""))));
  const cargo = path.join(cwd, "Cargo.toml");
  const tailwind = fs.existsSync(cargo) && readFusorTailwind(fs.readFileSync(cargo, "utf8"));
  if (tailwind) labels.push(tailwind.split(path.sep).join("/"));
  for (const label of new Set(labels)) {
    const file = path.resolve(cwd, label);
    if (label !== "public/tesso.css" && fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      styles.push({ label, css: fs.readFileSync(file, "utf8") });
    }
  }
  return styles;
}

/** Native elements in a component's templates. Component tags start with a capital. */
function tagsIn(item) {
  const html = item.files.filter(({ target }) => target.endsWith(".html")).map(({ content }) => content).join("\n");
  const tags = new Set([...html.matchAll(/<([a-z][a-z0-9]*)\b/g)].map(([, tag]) => tag));
  tags.delete("template");
  return tags;
}

const propertiesIn = (css) => [...new Set(ruleBlocks(stripComments(css), /^@(?:layer|media|supports)\b/).flatMap(({ body }) => declarationNames(body)))];

/** `padding` and `padding-left` set the same thing, and so do `font` and `line-height`. */
const overlaps = (a, b) =>
  a === b || a.startsWith(`${b}-`) || b.startsWith(`${a}-`) || (a === "font" && b === "line-height") || (b === "font" && a === "line-height");

/** The elements a selector list reaches by name alone, or `*`. A class, id, or attribute makes it deliberate. */
function bareElements(selectors) {
  return split(selectors, /,/).flatMap((selector) => {
    if (/[.#[]|::/.test(selector)) return [];
    const last = split(selector, /[\s>+~]/).at(-1) ?? "";
    const list = /^:(?:is|where)\(([\s\S]*)\)/.exec(last);
    if (list) return bareElements(list[1]);
    const name = /^(?:\*|[a-z][a-z0-9]*)/i.exec(last)?.[0].toLowerCase();
    return name ? [name] : [];
  });
}

/** Split outside parentheses, without empty parts. */
function split(text, separator) {
  const parts = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    if (depth === 0 && separator.test(char)) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}
