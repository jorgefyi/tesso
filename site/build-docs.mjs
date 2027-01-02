/**
 * Fill the generated parts of web/index.html: the docs pages and sidebar from
 * public/docs/*.md and docs-demos/<page>.html, and the button source, diff, and
 * component index on the landing page. It also writes public/llms.txt and
 * public/llms-full.txt.
 * Run `npm run docs` after you edit a page, a demo, or the button component.
 */
import fs from "node:fs";
import path from "node:path";
import { unifiedDiff } from "../src/diff.js";

const GUIDE = ["start", "tokens", "forms", "routing", "cli", "tailwind"];
export const GROUPS = {
  Actions: ["button", "menu", "link", "theme-toggle"],
  Forms: ["field", "input", "textarea", "select", "combobox", "checkbox", "radio-group", "switch", "label"],
  Feedback: ["alert", "toast", "tooltip", "progress", "spinner", "skeleton", "empty-state"],
  Structure: ["card", "dialog", "tabs", "table", "accordion", "pagination", "separator", "badge", "avatar", "icon"],
  Layout: ["app-shell", "sheet", "popover"],
  Screens: ["sign-in", "data-table", "settings"],
};
const COMPONENTS = Object.values(GROUPS).flat();
export const PAGES = [...GUIDE, "components", ...COMPONENTS];

const site = import.meta.dirname;
const indexPath = path.join(site, "web/index.html");
const read = (...parts) => fs.readFileSync(path.join(site, ...parts), "utf8").replace(/\r\n/g, "\n");

/** Fusor reads `{{` as Rust, so braces are escaped along with the HTML. */
const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{\{/g, "&#123;&#123;");

/** A sample beside every color value. */
const swatch = (code) => (/^oklch\([^()]+\)$/.test(code) ? `<span class="swatch" style="background:${code}" aria-hidden="true"></span>` : "");

const inline = (text) =>
  text
    .split(/(`[^`]+`)/)
    .map((part) =>
      /^`.+`$/.test(part)
        ? `${swatch(part.slice(1, -1))}<code>${escape(part.slice(1, -1))}</code>`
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
  return `<div class="docs-table">\n<table>\n<thead>${row(head, "th")}</thead>\n<tbody>\n${rows.map((cells) => row(cells, "td")).join("\n")}\n</tbody>\n</table>\n</div>`;
}

/** The Markdown the docs use: headings, paragraphs, bullets, tables, and code fences. */
export function render(markdown, page) {
  const blocks = markdown.trim().match(/^```[a-z0-9_-]*\n[\s\S]*?\n```$|^(?!```).+(?:\n(?!```).+)*/gm);
  return blocks.map((block) => {
    if (block.startsWith("```")) return codeBlock(block.slice(block.indexOf("\n") + 1, -4));
    if (block.startsWith("## ")) {
      const text = block.slice(3);
      // Every page is in one document, so the page name keeps ids unique.
      return `<h2 id="${page}-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}">${inline(text)}</h2>`;
    }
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
  <span class="copy-icon copy-icon-markdown" aria-hidden="true"></span>
  View Markdown
</a>
</div>`;
  const blocks = render(body, name);
  let content = [header, ...blocks].join("\n");
  if (COMPONENTS.includes(name)) {
    // The last code block before the first heading is the source of the demo.
    const heading = blocks.findIndex((block) => block.startsWith("<h2"));
    const intro = blocks.slice(0, heading);
    const code = intro.pop();
    const demo = read("docs-demos", `${name}.html`).trim();
    content = [header, ...intro, `<div class="docs-demo">\n${demo}\n${code}\n</div>`, ...blocks.slice(heading)].join("\n");
  }
  return `<section data-page="${name}">\n${content}\n</section>`;
}

const navSection = (label, names, titles) => `<div class="docs-side-section">
<p class="docs-side-label" id="nav-${label.toLowerCase()}">${label}</p>
<nav class="docs-side-nav" aria-labelledby="nav-${label.toLowerCase()}">
${names.map((name) => `<a class="docs-nav-link" href="/docs/${name}" aria-current='{{ state.nav_current("${name}") }}'>${titles[name]}</a>`).join("\n")}
</nav>
</div>`;

function fill(html, name, content) {
  const [open, close] = [`<!-- docs:${name} -->`, `<!-- /docs:${name} -->`];
  const start = html.indexOf(open);
  const end = html.indexOf(close);
  if (start === -1 || end === -1) throw new Error(`web/index.html has no docs:${name} markers`);
  return `${html.slice(0, start + open.length)}\n${content}\n${html.slice(end)}`;
}

/** The files `tesso add button` writes, one tab panel each. */
function buttonFiles() {
  const { files, css } = JSON.parse(read("../registry/button.json"));
  const sources = {
    html: files.find(({ target }) => target.endsWith(".html")).content,
    rust: files.find(({ target }) => target.endsWith(".rs")).content,
    css: css.content,
  };
  return Object.entries(sources)
    .map(
      ([value, source]) => `<TabPanel group="files" value="${value}" selected="{{ state.file.clone() }}">
<pre>${escape(source.trim())}</pre>
</TabPanel>`,
    )
    .join("\n");
}

/** What `tesso add button --diff` prints for a copy whose default size was changed. */
function buttonDiff() {
  const { files } = JSON.parse(read("../registry/button.json"));
  const { target, content } = files.find((file) => file.target.endsWith(".rs"));
  const edited = content.replace('default = "md"', 'default = "lg"');
  if (edited === content) throw new Error("the button source has no md default to change");
  const lines = unifiedDiff(target, edited, content).split("\n");
  const change = lines.findIndex((line) => line.includes('default = "lg"'));
  const kind = (line) => (line.startsWith("-") ? "removed" : line.startsWith("+") ? "added" : "");
  const row = (line) => (kind(line) ? `<span class="diff-${kind(line)}">${escape(line)}</span>` : escape(line));
  const shown = [" …", ...lines.slice(change - 4, change + 6), " …"].map(row);
  return `<pre>  kept web/components/button.html
  kept public/tesso.css section button
  skipped ${target} (it differs from the registry; pass --force to overwrite)

${[...lines.slice(0, 2), ...shown].join("\n")}</pre>`;
}

const componentIndex = (titles) =>
  Object.entries(GROUPS)
    .map(
      ([group, names]) => `<div>
<h3>${group}</h3>
<ul>
${names.map((name) => `<li><a href="/docs/${name}">${titles[name]}</a></li>`).join("\n")}
</ul>
</div>`,
    )
    .join("\n");

/** web/index.html with every generated part refreshed. */
export function buildDocs(html = read("web/index.html")) {
  const pages = PAGES.map(loadPage);
  const titles = Object.fromEntries(pages.map(({ name, title }) => [name, title]));
  const parts = {
    titles: `<script>window.docsTitles = ${JSON.stringify(titles)};</script>`,
    files: buttonFiles(),
    diff: buttonDiff(),
    index: componentIndex(titles),
    nav: [
      navSection("Guide", GUIDE, titles),
      navSection("Components", ["components"], { components: "Overview" }),
      ...Object.entries(GROUPS).map(([group, names]) => navSection(group, names, titles)),
    ].join("\n"),
    pages: pages.map(section).join("\n\n"),
  };
  return Object.entries(parts).reduce((text, [name, content]) => fill(text, name, content), html);
}

const ORIGIN = "https://tesso.fyi";

/** An index of the docs for language models, in the llms.txt format. */
export function buildLlmsTxt() {
  const link = (name) => `- [${loadPage(name).title}](${ORIGIN}/docs/${name}.md)`;
  const component = (name) => {
    const { description } = JSON.parse(read("../registry", `${name}.json`));
    return `${link(name)}: ${description} (Registry: ${ORIGIN}/r/${name}.json)`;
  };
  const groups = Object.entries(GROUPS).map(([group, names]) => `### ${group}\n\n${names.map(component).join("\n")}`);
  return `# Tesso

> Plain CSS design tokens and accessible components for Fusor apps. The CLI copies each component's HTML, Rust, and CSS into your app, and the source is yours to edit. ${ORIGIN}

## Guides

${[...GUIDE, "components"].map(link).join("\n")}

## Components

${groups.join("\n\n")}

## Registry

- [Component index](${ORIGIN}/r/index.json)
- [All docs in one file](${ORIGIN}/llms-full.txt)
`;
}

/** Every docs page in one Markdown file. */
export function buildLlmsFullTxt() {
  const pages = PAGES.map((name) => read("public/docs", `${name}.md`).trim());
  return `${["# Tesso Documentation", ...pages].join("\n\n---\n\n")}\n`;
}

if (process.argv[1] === import.meta.filename) {
  fs.writeFileSync(indexPath, buildDocs());
  fs.writeFileSync(path.join(site, "public/llms.txt"), buildLlmsTxt());
  fs.writeFileSync(path.join(site, "public/llms-full.txt"), buildLlmsFullTxt());
}
