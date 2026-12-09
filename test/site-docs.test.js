import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { splitNotFound } from "../site/split-not-found.mjs";

const html = fs.readFileSync(path.join(import.meta.dirname, "../site/web/index.html"), "utf8");

const pages = [
  "home",
  "install",
  "init",
  "tokens",
  "wiring",
  "check",
  "add",
  "list",
  "button",
  "card",
  "dialog",
  "theme-toggle",
  "input",
  "label",
  "textarea",
  "checkbox",
  "switch",
  "badge",
  "alert",
  "separator",
  "spinner",
  "select",
  "radio-group",
  "tabs",
  "toast",
  "progress",
  "link",
  "skeleton",
  "test",
  "missing",
];

const site = path.join(import.meta.dirname, "../site");

test("every docs page has markdown, a route, and a rewrite on both vercel configs", () => {
  const docs = pages.filter((page) => !["home", "test", "missing"].includes(page));
  const app = fs.readFileSync(path.join(site, "src/app.rs"), "utf8");
  const rewrites = ["../vercel.json", "../site/vercel.json"].map((file) =>
    JSON.parse(fs.readFileSync(path.join(import.meta.dirname, file), "utf8")).rewrites.map((rewrite) => rewrite.source),
  );
  for (const page of docs) {
    assert.equal(fs.existsSync(path.join(site, "public/docs", `${page}.md`)), true, page);
    assert.ok(app.includes(`"/docs/${page}" => include_str!("../public/docs/${page}.md")`), page);
    assert.ok(html.includes(`"/docs/${page}": "${page}"`), page);
    assert.ok(html.includes(`href="/docs/${page}"`), page);
    for (const sources of rewrites) {
      for (const source of sources) {
        const allowed = source.match(/\(([^)]+)\)/)[1].split("|");
        assert.ok(allowed.includes(page), `${source} ${page}`);
      }
    }
  }
});

test("every docs page escapes tag names written as text", () => {
  const sections = [...html.matchAll(/<section\b[^>]*\bdata-page="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(
    sections.map((match) => match[1]),
    pages,
  );
  for (const [, page, body] of sections) {
    for (const block of body.matchAll(/<(code|pre)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      assert.equal(
        /<[a-zA-Z/!]/.test(block[2]),
        false,
        `${page} ${block[1]} has a raw tag: ${block[2]}`,
      );
    }
  }
  assert.match(html, /Put <code>\.dark<\/code> on <code>&lt;html&gt;<\/code>/);
  assert.match(html, /native <code>&lt;dialog&gt;<\/code>/);
  assert.match(html, /<pre>\{\{ state\.wiring_links_snippet\(\) \}\}<\/pre>/);
  assert.match(html, /<pre>\{\{ state\.wiring_fouc_snippet\(\) \}\}<\/pre>/);
  assert.match(html, /<pre>\{\{ state\.wiring_cargo_snippet\(\) \}\}<\/pre>/);
  assert.match(html, /<pre>\{\{ state\.list_snippet\(\) \}\}<\/pre>/);
});

test("the not-found sentence is only in the missing section", () => {
  const sections = [...html.matchAll(/<section\b[^>]*\bdata-page="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
  for (const [, page, body] of sections) {
    assert.equal(body.includes("That path is not a docs page."), page === "missing", page);
  }
  assert.equal(html.includes('hidden="{{ state.hide_missing() }}"'), false);
});

test("split-not-found keeps the sentence on 404.html only", () => {
  const sample = `<main>\n<section data-page="home">Home</section>\n<section data-page="missing">\n<h1>Page not found</h1>\n<p>That path is not a docs page.</p>\n</section>\n</main>\n`;
  const { index, notFound } = splitNotFound(sample);
  assert.equal(index.includes("That path is not a docs page."), false);
  assert.match(index, /data-page="home"/);
  assert.equal(index.includes('data-page="missing"'), false);
  assert.equal(notFound.includes("That path is not a docs page."), true);
  assert.match(notFound, /data-page="missing"/);
});
