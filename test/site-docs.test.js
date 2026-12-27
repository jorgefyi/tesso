import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildDocs, PAGES, render } from "../site/build-docs.mjs";
import { splitNotFound } from "../site/split-not-found.mjs";

const html = fs.readFileSync(path.join(import.meta.dirname, "../site/web/index.html"), "utf8");

const site = path.join(import.meta.dirname, "../site");

test("the docs in index.html match their Markdown and demos", () => {
  assert.equal(html.replace(/\r\n/g, "\n"), buildDocs(), "run `npm run docs` in site/");
});

test("every Markdown page is on the site and in both vercel rewrites", () => {
  const names = fs.readdirSync(path.join(site, "public/docs")).map((file) => path.basename(file, ".md"));
  assert.deepEqual([...PAGES].sort(), names.sort());
  for (const file of ["../vercel.json", "../site/vercel.json"]) {
    for (const { source } of JSON.parse(fs.readFileSync(path.join(import.meta.dirname, file), "utf8")).rewrites) {
      assert.deepEqual(source.match(/\(([^)]+)\)/)[1].split("|").sort(), names, file);
    }
  }
});

test("Markdown renders as escaped HTML that Fusor does not evaluate", () => {
  assert.deepEqual(render('Set `<html>` & [a](/b) **now**.\n\n- one\n- `{{ two }}`\n\n| a | b |\n| --- | --- |\n| 1 | `2` |\n'), [
    '<p>Set <code>&lt;html&gt;</code> &amp; <a href="/b">a</a> <strong>now</strong>.</p>',
    "<ul>\n<li>one</li>\n<li><code>&#123;&#123; two }}</code></li>\n</ul>",
    "<table>\n<thead><tr><th>a</th><th>b</th></tr></thead>\n<tbody>\n<tr><td>1</td><td><code>2</code></td></tr>\n</tbody>\n</table>",
  ]);
  const [code] = render('```\n<Input value="{{ x }}">\n\n  next\n```\n');
  assert.ok(code.includes('<pre>&lt;Input value="&#123;&#123; x }}"&gt;\n\n  next</pre>'), code);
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
