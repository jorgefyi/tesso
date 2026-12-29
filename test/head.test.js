import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { capture, tempDir } from "../test-support/helpers.js";

const registry = path.resolve(import.meta.dirname, "../registry");
const TOKENS = '<link rel="stylesheet" href="/tokens.css" />';

async function app(html) {
  const cwd = tempDir();
  const file = path.join(cwd, "web/index.html");
  fs.mkdirSync(path.dirname(file));
  if (html != null) fs.writeFileSync(file, html);
  const tesso = async (...args) => {
    const io = capture();
    assert.equal(await run([...args, "--cwd", cwd], io), 0, io.error());
    return io.text();
  };
  return { cwd, tesso, read: () => fs.readFileSync(file, "utf8") };
}

test("init links the tokens before other styles, once", async () => {
  for (const [before, after] of [
    ['<head>\n  <title>x</title>\n  <link rel="stylesheet" href="./app.css">\n</head>\n', `<head>\n  <title>x</title>\n  ${TOKENS}\n  <link rel="stylesheet" href="./app.css">\n</head>\n`],
    ["<head>\r\n  <style>a{}</style>\r\n</head>\r\n", `<head>\r\n  ${TOKENS}\r\n  <style>a{}</style>\r\n</head>\r\n`],
    ["<head>\n</head>\n", `<head>\n    ${TOKENS}\n</head>\n`],
    ["<html><head></head></html>", `<html><head>${TOKENS}</head></html>`],
    ['<head><!-- <link rel="stylesheet" href="/tokens.css"> --></head>', `<head><!-- <link rel="stylesheet" href="/tokens.css"> -->${TOKENS}</head>`],
    ['<head><link href="tokens.css?v=2" rel="stylesheet"></head>', null],
  ]) {
    const { tesso, read } = await app(before);
    assert.doesNotMatch(await tesso("init"), /Add this to the HTML/);
    assert.equal(read(), after ?? before);
    await tesso("init");
    assert.equal(read(), after ?? before);
  }
});

test("init asks for the link when it cannot add it", async () => {
  const page = await app(null);
  assert.match(await page.tesso("init"), /Add this to the HTML <head>[^\n]*\n {2}<link rel="stylesheet" href="\/tokens\.css" \/>/);
  const elsewhere = await app("<head></head>");
  fs.writeFileSync(path.join(elsewhere.cwd, "tesso.config.json"), '{ "outFile": "styles/tokens.css", "prefix": "" }');
  assert.match(await elsewhere.tesso("init"), /Add this to the HTML/);
  assert.equal(elsewhere.read(), "<head></head>");
});

test("theme-toggle adds the script that applies the saved theme, before the styles", async () => {
  const { tesso, read } = await app("<head>\n  <title>x</title>\n</head>\n");
  await tesso("init");
  assert.doesNotMatch(await tesso("add", "theme-toggle", "--diff", "--registry", registry), /added the/);
  assert.match(await tesso("add", "theme-toggle", "--registry", registry), /added the theme-toggle script to web\/index\.html/);
  assert.ok(read().indexOf('localStorage.getItem("theme")') < read().indexOf("/tokens.css"));
  const once = read();
  await tesso("add", "theme-toggle", "--registry", registry);
  assert.equal(read(), once);

  const own = "<head><script>if (localStorage.getItem('theme') === 'dark') document.documentElement.classList.add('dark')</script></head>";
  const custom = await app(own);
  await custom.tesso("init");
  await custom.tesso("add", "theme-toggle", "--registry", registry);
  assert.equal(custom.read().match(/<script/g).length, 1);
});

test("add links tesso.css right after a token file with another name", async () => {
  const theme = '<link rel="stylesheet" href="/theme.css" />';
  const html = `<head>\n  ${theme}\n  <link rel="stylesheet" href="/app.css" />\n</head>\n`;
  const { cwd, tesso, read } = await app(html);
  fs.writeFileSync(path.join(cwd, "tesso.config.json"), '{ "outFile": "public/theme.css", "prefix": "" }');
  await tesso("init");
  assert.equal(read(), html);

  assert.match(await tesso("add", "badge", "--diff", "--registry", registry), /would add a link to \/tesso\.css to web\/index\.html/);
  assert.equal(read(), html);

  assert.match(await tesso("add", "badge", "--registry", registry), /linked \/tesso\.css from web\/index\.html/);
  assert.equal(read(), html.replace(theme, `${theme}\n  <link rel="stylesheet" href="/tesso.css" />`));
  assert.doesNotMatch(await tesso("add", "badge", "--diff", "--registry", registry), /would add/);
});

test("add --diff says it would add the theme script", async () => {
  const { tesso, read } = await app("<head>\n</head>\n");
  await tesso("init");
  const before = read();
  assert.match(await tesso("add", "theme-toggle", "--diff", "--registry", registry), /would add the theme-toggle script to web\/index\.html/);
  assert.equal(read(), before);
});
