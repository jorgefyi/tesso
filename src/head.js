import fs from "node:fs";
import path from "node:path";
import { stylesheetLink } from "./cargo.js";
import { escapeRegExp } from "./names.js";
import { blank } from "./text.js";

/** Edits to the <head> of the app's page. */

const STYLES = /<link\b[^>]*rel\s*=\s*["']?stylesheet\b[^>]*>|<style\b/i;

function readPage(cwd, { dryRun = false } = {}) {
  const label = ["web/index.html", "index.html"].find((relative) => fs.existsSync(path.join(cwd, relative)));
  if (!label) return null;
  const file = path.join(cwd, label);
  const source = fs.readFileSync(file, "utf8");
  return { file, label, source, dryRun, html: blank(source, /<!--[\s\S]*?-->/g) };
}

const linkTo = (name) => new RegExp(`<link\\b[^>]*href\\s*=\\s*["'](?:[^"']*/)?${escapeRegExp(name)}(?:[?#][^"']*)?["'][^>]*>`, "i");

const baseName = (file) => path.posix.basename(file.split(path.sep).join("/"));

/** Quote style does not matter when looking for a component's markup. */
const hasMarkup = (page, item) => {
  const quotes = (text) => text.replaceAll("'", '"');
  return quotes(page.html).includes(quotes(item.head.unless));
};

/** What the page links and holds, for commands that only read it. Null when there is no page. */
export function inspectHead(cwd) {
  const page = readPage(cwd);
  if (!page) return null;
  return {
    label: page.label,
    links: (file) => linkTo(baseName(file)).test(page.html),
    has: (item) => hasMarkup(page, item),
    /** Where the page links its styles from, and the styles written in it. */
    stylesheets: [...page.html.matchAll(/<link\b[^>]*>/gi)]
      .filter(([tag]) => STYLES.test(tag))
      .flatMap(([tag]) => /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? []),
    inline: [...page.html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(([, css]) => css),
  };
}

/** Link the token file ahead of every other style. Returns a note, and whether the page has the link now. */
export function linkTokens(cwd, outFile) {
  const name = outFile.split(path.sep).join("/").replace(/^\.\//, "");
  // Fusor serves public/ only, so another folder needs a link written by hand.
  if (!name.startsWith("public/")) return { linked: false };
  const page = readPage(cwd);
  if (!page) return { linked: false };
  if (linkTo(path.posix.basename(name)).test(page.html)) return { linked: true };
  if (!insertBeforeStyles(page, stylesheetLink(cwd, name.slice("public/".length)))) return { linked: false };
  return { linked: true, note: `linked ${name} from ${page.label}` };
}

/** Link tesso.css right after the tokens it reads. `dryRun` only says what it would do. */
export function linkComponentStyles(cwd, outFile = "public/tokens.css", { dryRun = false } = {}) {
  const link = stylesheetLink(cwd, "tesso.css");
  const manual = [`add ${link} to the document head`];
  const page = readPage(cwd, { dryRun });
  if (!page) return manual;
  if (linkTo("tesso.css").test(page.html)) return [];
  const tokens = linkTo(baseName(outFile)).exec(page.html);
  if (tokens) insertAfter(page, tokens.index, tokens[0].length, link);
  else if (!insertBeforeEnd(page, link)) return manual;
  return [dryRun ? `would add a link to /tesso.css to ${page.label}` : `linked /tesso.css from ${page.label}`];
}

/** Markup a component needs in the head, such as the script that applies the saved theme. */
export function addToHead(cwd, item, { dryRun = false } = {}) {
  if (!item.head) return [];
  const page = readPage(cwd, { dryRun });
  if (page && hasMarkup(page, item)) return [];
  if (!page || !insertBeforeStyles(page, item.head.content.trim())) {
    return [`${item.name} needs markup in the document head. See https://tesso.fyi/docs/${item.name}`];
  }
  return [`${dryRun ? "would add" : "added"} the ${item.name} script to ${page.label}`];
}

function insertBeforeStyles(page, text) {
  const head = /<head\b[^>]*>/i.exec(page.html);
  const from = head ? head.index + head[0].length : 0;
  const end = page.html.search(/<\/head>/i);
  const first = STYLES.exec(page.html.slice(from, end === -1 ? undefined : end));
  if (!first) return insertBeforeEnd(page, text);
  const at = from + first.index;
  const indent = indentAt(page.source, at);
  write(page, at, indent == null ? text : `${indented(page, text, indent)}${newline(page)}${indent}`);
  return true;
}

function insertBeforeEnd(page, text) {
  const end = page.html.search(/<\/head>/i);
  if (end === -1) return false;
  const indent = indentAt(page.source, end);
  if (indent == null) write(page, end, text);
  else write(page, end - indent.length, `    ${indented(page, text, "    ")}${newline(page)}`);
  return true;
}

function insertAfter(page, index, length, text) {
  const indent = indentAt(page.source, index);
  write(page, index + length, indent == null ? text : `${newline(page)}${indent}${text}`);
}

const newline = (page) => (page.source.includes("\r\n") ? "\r\n" : "\n");

const indented = (page, text, indent) => text.split("\n").join(`${newline(page)}${indent}`);

/** The spaces before a tag that starts its line, or null when something else comes first. */
function indentAt(source, index) {
  return /(?:^|\n)([ \t]*)$/.exec(source.slice(0, index))?.[1] ?? null;
}

function write(page, at, text) {
  if (page.dryRun) return;
  fs.writeFileSync(page.file, `${page.source.slice(0, at)}${text}${page.source.slice(at)}`);
}
