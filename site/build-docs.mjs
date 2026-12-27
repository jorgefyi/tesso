/**
 * Render public/docs/*.md into web/index.html: the page sections, the sidebar links,
 * and the titles map. Live demos come from docs-demos/<page>.html.
 * Run `npm run docs` after you edit any of them.
 */
import fs from "node:fs";
import path from "node:path";

const GUIDE = ["install", "init", "tokens", "wiring", "check", "add", "list"];
const COMPONENTS = [
  "button", "card", "dialog", "theme-toggle", "input", "label", "textarea", "checkbox", "switch", "badge",
  "alert", "separator", "spinner", "select", "radio-group", "tabs", "toast", "progress", "link", "skeleton",
];
export const PAGES = [...GUIDE, ...COMPONENTS];

const site = import.meta.dirname;
const indexPath = path.join(site, "web/index.html");
const read = (...parts) => fs.readFileSync(path.join(site, ...parts), "utf8").replace(/\r\n/g, "\n");

/** Fusor reads `{{` as Rust, so braces are escaped along with the HTML. */
const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{\{/g, "&#123;&#123;");

const inline = (text) =>
  text
    .split(/(`[^`]+`)/)
    .map((part) =>
      /^`.+`$/.test(part)
        ? `<code>${escape(part.slice(1, -1))}</code>`
        : escape(part).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'),
    )
    .join("")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

const codeBlock = (code) => `<div class="code-wrap">
<pre>${escape(code)}</pre>
<button type="button" class="snippet-copy tesso-button tesso-button-secondary tesso-button-sm" aria-label="Copy code" data-snippet-copy>
  <span class="copy-icon copy-icon-copy" aria-hidden="true" data-copy-idle></span>
  <span class="copy-icon copy-icon-check" aria-hidden="true" hidden data-copy-done></span>
</button>
</div>`;

function table(lines) {
  const [head, , ...rows] = lines.map((line) => line.slice(1, -1).split("|").map((cell) => inline(cell.trim())));
  const row = (cells, tag) => `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
  return `<table>\n<thead>${row(head, "th")}</thead>\n<tbody>\n${rows.map((cells) => row(cells, "td")).join("\n")}\n</tbody>\n</table>`;
}

/** The Markdown the docs use: paragraphs, bullets, tables, and code fences. */
export function render(markdown) {
  const blocks = markdown.trim().match(/^```\n[\s\S]*?\n```$|^(?!```).+(?:\n(?!```).+)*/gm);
  return blocks.map((block) => {
    if (block.startsWith("```")) return codeBlock(block.slice(4, -4));
    const lines = block.split("\n");
    if (block.startsWith("|")) return table(lines);
    if (block.startsWith("- ")) return `<ul>\n${lines.map((line) => `<li>${inline(line.slice(2))}</li>`).join("\n")}\n</ul>`;
    return `<p>${inline(lines.join(" "))}</p>`;
  });
}

function loadPage(name) {
  const [, title, body] = /^# (.+)\n([\s\S]+)$/.exec(read("public/docs", `${name}.md`));
  return { name, title, body };
}

function section({ name, title, body }) {
  const header = `<div class="docs-header">
<h1 class="docs-title">${title}</h1>
<a class="docs-md-view tesso-button tesso-button-secondary tesso-button-sm" href="/docs/${name}.md">
  <span class="docs-tool-icon docs-tool-icon-markdown" aria-hidden="true"></span>
  View Markdown
</a>
</div>`;
  const blocks = render(body);
  let content = [header, ...blocks].join("\n");
  if (COMPONENTS.includes(name)) {
    const code = blocks.pop();
    const demo = read("docs-demos", `${name}.html`).trim();
    content = `<div class="docs-intro">\n${[header, ...blocks].join("\n")}\n</div>\n<div class="docs-demo">\n${demo}\n${code}\n</div>`;
  }
  return `<section data-page="${name}">\n${content}\n</section>`;
}

const nav = (pages) =>
  pages
    .map(({ name, title }) => `<a class="docs-nav-link" href="/docs/${name}" aria-current='{{ state.nav_current("${name}") }}'>${title}</a>`)
    .join("\n");

function fill(html, name, content) {
  const [open, close] = [`<!-- docs:${name} -->`, `<!-- /docs:${name} -->`];
  const start = html.indexOf(open);
  const end = html.indexOf(close);
  if (start === -1 || end === -1) throw new Error(`web/index.html has no docs:${name} markers`);
  return `${html.slice(0, start + open.length)}\n${content}\n${html.slice(end)}`;
}

/** web/index.html with every generated part refreshed. */
export function buildDocs(html = read("web/index.html")) {
  const guide = GUIDE.map(loadPage);
  const components = COMPONENTS.map(loadPage);
  const pages = [...guide, ...components];
  const titles = Object.fromEntries(pages.map(({ name, title }) => [name, title]));
  const parts = {
    titles: `<script>window.docsTitles = ${JSON.stringify(titles)};</script>`,
    guide: nav(guide),
    components: nav(components),
    pages: pages.map(section).join("\n\n"),
  };
  return Object.entries(parts).reduce((text, [name, content]) => fill(text, name, content), html);
}

if (process.argv[1] === import.meta.filename) fs.writeFileSync(indexPath, buildDocs());
