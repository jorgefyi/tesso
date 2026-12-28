import fs from "node:fs";
import path from "node:path";
import { stylesheetLink } from "./cargo.js";
import { blank } from "./text.js";

/** Edits to the <head> of the app's page. */

const STYLES = /<link\b[^>]*rel\s*=\s*["']?stylesheet\b[^>]*>|<style\b/i;

function readPage(cwd) {
  const label = ["web/index.html", "index.html"].find((relative) => fs.existsSync(path.join(cwd, relative)));
  if (!label) return null;
  const file = path.join(cwd, label);
  const source = fs.readFileSync(file, "utf8");
  return { file, label, source, html: blank(source, /<!--[\s\S]*?-->/g) };
}

const linkTo = (name) => new RegExp(`<link\\b[^>]*href\\s*=\\s*["'](?:[^"']*/)?${name.replaceAll(".", "\\.")}(?:[?#][^"']*)?["'][^>]*>`, "i");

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

/** Link tesso.css right after the tokens it reads. */
export function linkComponentStyles(cwd) {
  const link = stylesheetLink(cwd, "tesso.css");
  const manual = [`add ${link} to the document head`];
  const page = readPage(cwd);
  if (!page) return manual;
  if (linkTo("tesso.css").test(page.html)) return [];
  const tokens = linkTo("tokens.css").exec(page.html);
  if (tokens) insertAfter(page, tokens.index, tokens[0].length, link);
  else if (!insertBeforeEnd(page, link)) return manual;
  return [`linked /tesso.css from ${page.label}`];
}

/** Markup a component needs in the head, such as the script that applies the saved theme. */
export function addToHead(cwd, item) {
  if (!item.head) return [];
  const page = readPage(cwd);
  const quotes = (text) => text.replaceAll("'", '"');
  if (page && quotes(page.html).includes(quotes(item.head.unless))) return [];
  if (!page || !insertBeforeStyles(page, item.head.content.trim())) {
    return [`${item.name} needs markup in the document head. See https://tesso.fyi/docs/${item.name}`];
  }
  return [`added the ${item.name} script to ${page.label}`];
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
  fs.writeFileSync(page.file, `${page.source.slice(0, at)}${text}${page.source.slice(at)}`);
}
