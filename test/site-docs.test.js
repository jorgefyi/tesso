import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildDocs, buildLlmsFullTxt, buildLlmsTxt, GROUPS, PAGES, render } from "../site/build-docs.mjs";
import { splitNotFound } from "../site/split-not-found.mjs";
import { CONTRAST_PAIRS, contrastRatio, parseOklch, STATUS_CONTRAST_PAIRS } from "../src/css-tokens.js";
import { DARK_COLORS, LIGHT_COLORS, renderTokensCss } from "../src/tokens-css.js";

const html = fs.readFileSync(path.join(import.meta.dirname, "../site/web/index.html"), "utf8");

const site = path.join(import.meta.dirname, "../site");
const doc = (name) => fs.readFileSync(path.join(site, "public/docs", `${name}.md`), "utf8").replace(/\r\n/g, "\n");

test("the docs in index.html match their Markdown and demos", () => {
  assert.equal(html.replace(/\r\n/g, "\n"), buildDocs(), "run `npm run docs` in site/");
});

test("llms.txt and llms-full.txt match the docs", () => {
  const file = (name) => fs.readFileSync(path.join(site, "public", name), "utf8").replace(/\r\n/g, "\n");
  assert.equal(file("llms.txt"), buildLlmsTxt(), "run `npm run docs` in site/");
  assert.equal(file("llms-full.txt"), buildLlmsFullTxt(), "run `npm run docs` in site/");
  for (const name of PAGES) assert.ok(buildLlmsTxt().includes(`(https://tesso.fyi/docs/${name}.md)`), name);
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

test("moved docs pages redirect to pages that exist", () => {
  for (const file of ["../vercel.json", "../site/vercel.json"]) {
    const { redirects } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, file), "utf8"));
    for (const { source, destination } of redirects) {
      const [target, id] = destination.split("#");
      const name = path.basename(target, ".md");
      assert.ok(PAGES.includes(name), `${file}: ${destination}`);
      assert.ok(!PAGES.includes(path.basename(source, ".md")), `${file}: ${source}`);
      if (id) assert.ok(html.includes(`<h2 id="${id}">`), `${file}: ${destination}`);
    }
  }
});

test("links to a docs heading point at one that exists", () => {
  for (const name of PAGES) {
    for (const [link, id] of doc(name).matchAll(/\]\(\/docs\/[\w-]+#([\w-]+)\)/g)) {
      assert.ok(html.includes(`<h2 id="${id}">`), `${name}: ${link}`);
    }
  }
});

test("every registry component is in the docs and on the components page", () => {
  const names = fs.readdirSync(path.join(site, "../registry")).filter((file) => file.endsWith(".json")).map((file) => path.basename(file, ".json"));
  assert.deepEqual(Object.values(GROUPS).flat().sort(), names.sort());
  for (const name of names) assert.ok(doc("components").includes(`(/docs/${name})`), name);
});

/** The rows `#[input]` declares: name, type, and default. */
function rustInputs(source) {
  const structs = [...source.matchAll(/#\[derive\((?:FromInputs|fusor::Inputs)\)\]\s*pub struct \w+ \{([\s\S]*?)\n\}/g)];
  return structs.flatMap(([, body]) =>
    [...body.matchAll(/((?:^\s*#\[[^\n]*\]\n)*)^\s*(?:pub )?(\w+): ([^\n]+),$/gm)]
      .filter(([, attributes]) => !attributes.includes("#[local"))
      .map(([, attributes, name, type]) => {
        const value = /default = (.*)\)\]/.exec(attributes)?.[1];
        return `\`${name}\` | \`${type}\` | ${value === undefined ? "required" : `\`${value}\``}`;
      }),
  );
}

test("the input tables match the Rust each component ships", () => {
  for (const name of Object.values(GROUPS).flat()) {
    const { files } = JSON.parse(fs.readFileSync(path.join(site, "../registry", `${name}.json`), "utf8"));
    const declared = files.filter(({ target }) => target.endsWith(".rs")).flatMap(({ content }) => rustInputs(content));
    const documented = [...doc(name).matchAll(/^\| (`\w+` \| `[^`]+` \| (?:required|`[^`]*`)) \|/gm)].map((match) => match[1]);
    assert.ok(declared.length > 0, name);
    assert.deepEqual(documented.sort(), declared.sort(), name);
  }
});

test("the tokens page shows the starter values and their contrast", () => {
  const page = doc("tokens");
  for (const id of Object.keys(LIGHT_COLORS)) {
    assert.ok(page.includes(`| \`--${id}\` | \`${LIGHT_COLORS[id]}\` | \`${DARK_COLORS[id]}\` |`), id);
  }
  for (const [, name, value] of renderTokensCss().split("\n.dark {")[0].matchAll(/(--[\w-]+): (.+);/g)) {
    if (name.slice(2) in LIGHT_COLORS || name.startsWith("--elevation")) continue;
    assert.ok(page.includes(`| \`${name}\` | \`${value}\` |`), name);
  }
  for (const [text, surface] of [...CONTRAST_PAIRS, ...STATUS_CONTRAST_PAIRS]) {
    const [light, dark] = [LIGHT_COLORS, DARK_COLORS].map((colors) => contrastRatio(parseOklch(colors[text]), parseOklch(colors[surface])).toFixed(2));
    assert.ok(page.includes(`| \`--${text}\` | \`--${surface}\` | ${light}:1 | ${dark}:1 |`), `${text} on ${surface}`);
  }
});

test("Markdown renders as escaped HTML that Fusor does not evaluate", () => {
  assert.deepEqual(render('Set `<html>` & [a](/b) **now**.\n\n- one\n- `{{ two }}`\n\n| a | b |\n| --- | --- |\n| 1 | `2` |\n'), [
    '<p>Set <code>&lt;html&gt;</code> &amp; <a href="/b">a</a> <strong>now</strong>.</p>',
    "<ul>\n<li>one</li>\n<li><code>&#123;&#123; two }}</code></li>\n</ul>",
    "<div class=\"docs-table\">\n<table>\n<thead><tr><th>a</th><th>b</th></tr></thead>\n<tbody>\n<tr><td>1</td><td><code>2</code></td></tr>\n</tbody>\n</table>\n</div>",
  ]);
  const [code] = render('```\n<Input value="{{ x }}">\n\n  next\n```\n');
  assert.ok(code.includes('<pre>&lt;Input value="&#123;&#123; x }}"&gt;\n\n  next</pre>'), code);
});

test("a code fence can name its language", () => {
  const [bare] = render("```\nlet x = 1;\n```\n");
  assert.ok(bare.includes("<pre>let x = 1;</pre>"), bare);
  assert.deepEqual(render("```rust\nlet x = 1;\n```\n"), [bare]);
  // The language stays out of the code, and the text around the fence is still text.
  const blocks = render("Before.\n\n```html\n<p>\n\n</p>\n```\n\nAfter.\n");
  assert.equal(blocks.length, 3);
  assert.ok(blocks[1].includes("<pre>&lt;p&gt;\n\n&lt;/p&gt;</pre>"), blocks[1]);
  assert.equal(blocks[2], "<p>After.</p>");
});

test("split-not-found keeps the not-found section on 404.html only", () => {
  // It throws when the sentence is missing or used elsewhere on the page.
  const { index, notFound } = splitNotFound(html);
  assert.match(index, /data-page="home"/);
  assert.doesNotMatch(index, /data-page="missing"/);
  assert.equal(notFound, html);
});
