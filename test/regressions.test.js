import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { patchCargoToml, readFusorTailwind } from "../src/cargo.js";
import { run } from "../src/cli.js";
import { checkTokensCss, parseOklch, rootCustomProperties } from "../src/css-tokens.js";
import { applyThemeInline } from "../src/names.js";
import { renderTokensCss } from "../src/tokens-css.js";
import { tempDir } from "../test-support/helpers.js";

const registry = path.resolve(import.meta.dirname, "../registry");
const HTML = '<!doctype html>\n<html>\n  <head>\n    <link rel="stylesheet" href="/tokens.css" />\n  </head>\n</html>\n';

async function tesso(cwd, ...args) {
  let out = "";
  let err = "";
  const code = await run([...args, "--cwd", cwd], {
    stdout: { write: (chunk) => { out += chunk; } },
    stderr: { write: (chunk) => { err += chunk; } },
  });
  return { code, out, err };
}

function project(files = {}) {
  const cwd = tempDir();
  const all = {
    "tesso.config.json": '{ "outFile": "public/tokens.css", "prefix": "" }',
    "public/tokens.css": renderTokensCss(),
    "web/index.html": HTML,
    "src/lib.rs": "mod app;\n",
    "src/app.rs": "use fusor::prelude::*;\nstruct App;\n",
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text == null) continue;
    fs.mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true });
    fs.writeFileSync(path.join(cwd, name), text);
  }
  return { cwd, read: (name) => fs.readFileSync(path.join(cwd, name), "utf8") };
}

async function add(app, ...args) {
  const result = await tesso(app.cwd, "add", ...args, "--registry", registry);
  assert.equal(result.code, 0, result.err);
  return result.out;
}

const cargo = (dependencies) => `[package]\nname = "demo"\n\n[dependencies]\n${dependencies}\n`;

test("add enables web-sys features in every form Cargo accepts", async () => {
  const serde = 'serde = { version = "1", features = ["derive"] }';
  for (const [before, after] of [
    ['web-sys = { version = "0.3", features = [] }', /^web-sys = \{ version = "0\.3", features = \["Event", .*"HtmlInputElement"\] \}$/m],
    ['web-sys = { version = "0.3" }', /^web-sys = \{ version = "0\.3", features = \["Event", .*"HtmlInputElement"\] \}$/m],
    ['web-sys = "0.3"', /^web-sys = \{ version = "0\.3", features = \["Event", .*"HtmlInputElement"\] \}$/m],
    ['# web-sys is not used yet', /^web-sys = \{ version = "0\.3", features = \["Event", .*"HtmlInputElement"\] \}$/m],
    ['web-sys = { version = "0.3", features = [\n  "Window",\n  "Event", # typing\n] }', /"Event", "EventTarget", "HtmlInputElement", # typing\n\] \}/],
  ]) {
    const app = project({ "Cargo.toml": cargo(`${before}\n${serde}`) });
    assert.match(await add(app, "input"), /enabled web-sys features[\s\S]*Run `fusor install`/);
    assert.match(app.read("Cargo.toml"), after, before);
    assert.ok(app.read("Cargo.toml").includes(`\n${serde}\n`), before);
    const once = app.read("Cargo.toml");
    assert.doesNotMatch(await add(app, "input"), /fusor install/);
    assert.equal(app.read("Cargo.toml"), once, before);
  }

  const table = project({ "Cargo.toml": `${cargo(serde)}\n[dependencies.web-sys]\nversion = "0.3"\n\n[profile.release]\nlto = true\n` });
  await add(table, "input");
  assert.match(table.read("Cargo.toml"), /\[dependencies\.web-sys\]\nfeatures = \["Event", .*\]\nversion = "0\.3"\n\n\[profile/);

  const workspace = project({ "Cargo.toml": cargo("web-sys.workspace = true") });
  assert.match(await add(workspace, "input"), /could not edit web-sys in Cargo\.toml\. Enable these features yourself: Event.*\(web-sys is inherited from the workspace Cargo\.toml\)/);
  assert.equal(workspace.read("Cargo.toml"), cargo("web-sys.workspace = true"));
});

test("add places an import after inner docs, attributes, and existing imports", async () => {
  const line = "use crate::button::Button;";
  for (const [before, after] of [
    ["//! App.\n#![allow(dead_code)]\n\nstruct App;\n", `//! App.\n#![allow(dead_code)]\n${line}\n\nstruct App;\n`],
    ["/// The app.\nstruct App;\n", `${line}\n/// The app.\nstruct App;\n`],
    ["//! App.\nuse fusor::{\n    prelude::*,\n};\nstruct App;\n", `//! App.\nuse fusor::{\n    prelude::*,\n};\n${line}\nstruct App;\n`],
    ["//! App.\r\nuse fusor::prelude::*;\r\nstruct App;\r\n", `//! App.\r\nuse fusor::prelude::*;\r\n${line}\r\nstruct App;\r\n`],
    ["use crate::{button::Button, card::Card};\nstruct App;\n", null],
  ]) {
    const app = project({ "src/app.rs": before, "src/lib.rs": "mod app;\npub(crate) mod button;\n" });
    await add(app, "button");
    assert.equal(app.read("src/app.rs"), after ?? before);
    assert.equal(app.read("src/lib.rs"), "mod app;\npub(crate) mod button;\nmod live;\n");
  }
});

test("add ignores line endings when it compares, and keeps the file's own", async () => {
  const app = project();
  await add(app, "button", "alert");
  assert.doesNotMatch(app.read("public/tesso.css") + app.read("src/alert.rs"), /\r/);
  const files = ["src/button.rs", "src/alert.rs", "web/components/button.html", "public/tesso.css"];
  for (const name of files) fs.writeFileSync(path.join(app.cwd, name), app.read(name).replace(/\n/g, "\r\n"));
  assert.doesNotMatch(await add(app, "button", "alert"), /skipped|wrote/);

  fs.writeFileSync(path.join(app.cwd, "src/button.rs"), "// mine\r\n");
  assert.match(await add(app, "button"), /skipped src\/button\.rs/);
  await add(app, "button", "--force");
  assert.doesNotMatch(app.read("src/button.rs"), /[^\r]\n/);

  fs.writeFileSync(path.join(app.cwd, "public/tesso.css"), app.read("public/tesso.css").trimEnd());
  assert.match(await add(app, "alert"), /kept public\/tesso\.css section alert/);
});

test("add links tesso.css inside the head of a one-line page", async () => {
  const link = '<link rel="stylesheet" href="/tesso.css" />';
  const tokens = '<link rel="stylesheet" href="/tokens.css" />';
  for (const [before, after] of [
    [`<!doctype html><html><head>${tokens}</head></html>`, `<!doctype html><html><head>${tokens}${link}</head></html>`],
    [HTML, HTML.replace(tokens, `${tokens}\n    ${link}`)],
    ["<html>\n  <head>\n  </head>\n</html>\n", `<html>\n  <head>\n    ${link}\n  </head>\n</html>\n`],
    [`<!-- ${tokens} -->\n<head></head>`, `<!-- ${tokens} -->\n<head>${link}</head>`],
  ]) {
    const app = project({ "web/index.html": before });
    await add(app, "button");
    assert.equal(app.read("web/index.html"), after);
  }
});

test("add reads the fusor-core requirement, not the first line that looks like one", async () => {
  for (const [line, allowed] of [
    ['# fusor-core = "0.1.2"\nfusor-core = "0.1.9"', true],
    ['fusor-core = ">=0.1.7, <0.2"', true],
    ['fusor-core = "*"', true],
    ["fusor-core = '0.1.2'", false],
    ['fusor-core = "0.1"', false],
    ['[dependencies.fusor-core]\nversion = "0.1.2"', false],
  ]) {
    const app = project({ "Cargo.toml": cargo(line) });
    const result = await tesso(app.cwd, "add", "button", "--registry", registry);
    assert.equal(result.code, allowed ? 0 : 1, line);
    if (!allowed) assert.match(result.err, /requires Fusor 0\.1\.7 or newer.*Set it to "0\.1\.7"/);
  }
});

test("add --diff on a new file shows only added lines", async () => {
  const out = await add(project(), "button", "--diff");
  assert.doesNotMatch(out, /^-(?!--)/m);
});

test("registry and cwd flags reject an empty value", async () => {
  const { cwd } = project();
  for (const flag of ["--registry=", "--cwd="]) {
    const result = await tesso(cwd, "list", flag);
    assert.equal(result.code, 1);
    assert.match(result.err, /needs a/);
  }
});

test("list aligns names and reports a broken config", async () => {
  const app = project();
  const { out } = await tesso(app.cwd, "list", "--registry", registry);
  const columns = new Set(out.split("\n").filter((line) => line.startsWith("  ")).map((line) => /^ {2}\S+ +/.exec(line)[0].length));
  assert.equal(columns.size, 1);
  const broken = await tesso(project({ "tesso.config.json": '{ "registry": ' }).cwd, "list");
  assert.equal(broken.code, 1);
  assert.match(broken.err, /not valid JSON/);
});

test("a remote registry serves add and list, and bad answers are named", async (t) => {
  const answers = {
    "/r/button.json": fs.readFileSync(path.join(registry, "button.json"), "utf8"),
    "/r/card.json": fs.readFileSync(path.join(registry, "button.json"), "utf8"),
    "/r/index.json": "null",
  };
  const server = http.createServer((request, response) => {
    response.statusCode = answers[request.url] ? 200 : 404;
    response.end(answers[request.url]);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const url = `http://127.0.0.1:${server.address().port}/r`;
  const app = project();
  const added = await tesso(app.cwd, "add", "button", "--registry", url);
  assert.equal(added.code, 0, added.err);
  assert.match(app.read("src/button.rs"), /pub struct Button/);
  assert.match((await tesso(app.cwd, "add", "card", "--registry", url)).err, /registry file for card describes button/);
  assert.match((await tesso(app.cwd, "add", "nope", "--registry", url)).err, /Unknown component nope/);
  assert.match((await tesso(app.cwd, "list", "--registry", url)).err, /Registry index .* has no components/);
});

test("init does not declare a Cargo key twice", () => {
  const commented = patchCargoToml('[package.metadata.fusor] # app\ntailwind = "web/app.css"\n');
  assert.equal(commented.text, '[package.metadata.fusor] # app\ntailwind = "web/app.css"\nassets = { "/" = "public" }\n');
  for (const source of [
    '[package.metadata.fusor]\nentry = "web/index.html"\n\n[package.metadata.fusor.assets]\n"/" = "public"\n',
    '[package.metadata.fusor.assets]\n"/" = "public"\n',
    '[package.metadata]\nfusor = { assets = { "/" = "public" } }\n',
  ]) {
    assert.equal(patchCargoToml(source).text, source);
  }
  assert.equal(readFusorTailwind('[package.metadata.fusor] # app\ntailwind = "web/app.css"\n'), "web/app.css");
});

test("the Tailwind bridge goes after whole imports", () => {
  for (const css of ['@import "tailwindcss" source("../src");', '@import "tailwindcss" prefix(tw);\n@import "./fonts.css";', "@import url('tailwindcss');"]) {
    const { text } = applyThemeInline(`${css}\nbody { margin: 0; }\n`);
    assert.ok(text.startsWith(`${css}\n\n/* tesso:theme */`), text);
    assert.equal(applyThemeInline(text).changed, false);
  }
  const windows = applyThemeInline('@import "tailwindcss";\r\n').text;
  assert.doesNotMatch(windows, /[^\r]\n/);
  assert.equal(applyThemeInline(windows).changed, false);
});

test("migrate does not say it found nothing when it lists leftovers", async () => {
  const { cwd } = project({ "web/old.css": "a { color: var(--ft-color-unknown); }\n" });
  const { out } = await tesso(cwd, "init", "--migrate");
  assert.match(out, /left these --ft- names unchanged/);
  assert.doesNotMatch(out, /no --ft- references found/);
});

const starter = renderTokensCss();
const errors = (css) => checkTokensCss(css, { outFile: "tokens.css", prefix: "" }).errors;
const dark = (line) => starter.replace(".dark {", `.dark {\n  ${line}`);
const root = (name, value) => starter.replace(new RegExp(`(:root \\{[\\s\\S]*?--${name}: )[^;]+`), `$1${value}`);

test("check reads valid CSS around the theme blocks", () => {
  for (const css of [
    `@import "x.css";\n@layer a, b;\n${starter}`,
    `/* no prefers-color-scheme here */\n${starter}`,
    `${starter}@media print { :root { --background: oklch(20% 0 0); } }\n`,
    starter.replace(":root {", ":root, :host {"),
    root("primary", "var(--brand, oklch(20.5% 0 0))"),
    root("primary", "var(--brand, var(--other, oklch(20.5% 0 0)))"),
    root("primary", "oklch(20.5% 0 none)"),
    root("ease", "steps(4, end)"),
    root("ease", "linear(0, 0.5 20%, 1)"),
    root("ease", "cubic-bezier(0.2, -0.5, 0.4, 1.5)"),
  ]) {
    assert.deepEqual(errors(css), []);
  }
  assert.equal(rootCustomProperties(`@charset "utf-8";\n${starter}`).length, 44);
});

test("check warns about faint outlines without failing", async () => {
  const warnings = (css) => checkTokensCss(css, { outFile: "tokens.css", prefix: "" }).warnings;
  assert.deepEqual(warnings(starter), []);
  assert.deepEqual(warnings(root("input", "oklch(88% 0 0)")), ["--input on --background in :root is 1.22:1. Use at least 3:1 so people can see control outlines."]);
  assert.match(warnings(dark("--ring: oklch(30% 0 0);").replace("--ring: oklch(55.6% 0 0);\n  --secondary: oklch(26.9%", "--secondary: oklch(26.9%"))[0], /^--ring on --card in \.dark/);
  const app = project({ "public/tokens.css": root("input", "oklch(88% 0 0)") });
  const { code, out } = await tesso(app.cwd, "check");
  assert.equal(code, 0);
  assert.match(out, /^ok: .*\nwarning: --input/);
});

test("check rejects values the browser would drop", () => {
  assert.equal(parseOklch("oklch(20.5%, 0, 0)"), null);
  for (const css of [
    root("primary", "oklch(20.5%, 0, 0)"),
    root("radius", "-1rem"),
    root("ease", "cubic-bezier(banana)"),
    root("ease", "cubic-bezier(2, 0, 0, 1)"),
    dark("--radius: banana;"),
    dark("--duration: fast;"),
  ]) {
    assert.equal(errors(css).length, 1, css);
  }
  // A base color that depends on a broken status color is still an error.
  for (const value of ["var(--missing)", "var(--primary)"]) {
    assert.match(errors(root("success", value).replace(/--primary: [^;]+/, "--primary: var(--success)"))[0], /--primary on :root/);
  }
});
