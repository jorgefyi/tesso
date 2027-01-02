import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { capture, tempDir } from "../test-support/helpers.js";

const registry = path.resolve(import.meta.dirname, "../registry");

/** public/app.css as `fusor new` writes it in 0.1.11. */
const STARTER = `:root { font-family: system-ui, sans-serif; color: #24302b; background: #f6f5ef; }
main { max-width: 42rem; margin: 4rem auto; padding: 0 1.5rem; }
.counter { border: 1px solid #bec9c2; border-radius: .6rem; margin: 1rem 0; padding: 1rem; }
button { font: inherit; cursor: pointer; padding: .5rem 1rem; }
`;

function setup(css, { head = '<link rel="stylesheet" href="./app.css">' } = {}) {
  const cwd = tempDir();
  for (const [name, text] of Object.entries({
    "Cargo.toml": '[package]\nname = "demo"\n\n[dependencies]\nfusor-core = "0.1.11"\n',
    "src/lib.rs": "mod app;\n",
    "src/app.rs": "struct App;\n",
    "web/index.html": `<html>\n<head>\n  ${head}\n</head>\n</html>\n`,
    "public/app.css": css,
  })) {
    fs.mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true });
    fs.writeFileSync(path.join(cwd, name), text);
  }
  const tesso = async (...args) => {
    const io = capture();
    const code = await run([...args, "--cwd", cwd], io);
    assert.equal(code, 0, io.error());
    return io.text();
  };
  return {
    css: () => fs.readFileSync(path.join(cwd, "public/app.css"), "utf8"),
    init: () => tesso("init"),
    add: (...args) => tesso("add", ...args, "--registry", registry),
    doctor: () => tesso("doctor", "--registry", registry),
  };
}

test("add layers the starter's button rule, and nothing else in the file", async () => {
  for (const css of [STARTER, STARTER.replaceAll("\n", "\r\n")]) {
    const app = setup(css);
    await app.init();
    assert.equal(app.css(), css);
    assert.match(await app.add("button", "--diff"), /would move the button rule/);
    assert.equal(app.css(), css);

    const out = await app.add("button");
    assert.match(out, /moved the button rule in public\/app\.css into @layer base/);
    assert.doesNotMatch(out, /override some components/);
    const rule = "button { font: inherit; cursor: pointer; padding: .5rem 1rem; }";
    assert.equal(app.css(), css.replace(rule, `@layer base { ${rule} }`));
    assert.match(await app.doctor(), /no app styles override components/);

    assert.doesNotMatch(await app.add("button"), /moved the button rule/);
  }
});

test("add leaves the starter's button rule alone without a button", async () => {
  const app = setup(STARTER);
  await app.init();
  await app.add("separator");
  assert.equal(app.css(), STARTER);
});

test("add and doctor name app rules that override components", async () => {
  for (const [css, message] of [
    ["button { padding: 1rem; color: red; }", /public\/app\.css sets padding, color on every <button>, which overrides button\. Move that rule into @layer base \{ \}\./],
    ["main button:hover { background: red; }", /sets background on every <button>/],
    ["a, :is(h1, button) { border: 0 }", /sets border on every <button>/],
    ["* { margin: 0; padding: 0; }", /sets padding on every element/],
    ["@media (width > 1px) { button { font-size: 2rem; } }", /sets font-size on every <button>/],
  ]) {
    const app = setup(css);
    await app.init();
    const added = await app.add("button");
    assert.match(added, /Your styles override some components:/, css);
    assert.match(added, message);
    assert.match(await app.doctor(), message);
    assert.equal(app.css(), css);
  }
  const inline = setup("", { head: "<style>button { padding: 0 }</style>" });
  await inline.init();
  assert.match(await inline.add("button"), /web\/index\.html sets padding on every <button>/);
});

test("rules that do not reach components by accident are fine", async () => {
  for (const css of [
    "@layer base { button { padding: 1rem; } }",
    ".toolbar button { padding: 1rem; }",
    "button:not(.tesso-button) { padding: 1rem; }",
    "button::before { content: none; }",
    "button { --mine: 1rem; scroll-margin: 1rem; }",
    "p { line-height: 2; }",
    "*, *::before { box-sizing: border-box; }",
    "/* button { padding: 1rem; } */",
    "main { button { padding: 1rem; } }",
  ]) {
    const app = setup(css);
    await app.init();
    assert.doesNotMatch(await app.add("button"), /override some components/, css);
  }
  const away = setup("button { padding: 1rem; }", { head: '<link rel="stylesheet" href="https://example.com/app.css">' });
  await away.init();
  assert.doesNotMatch(await away.add("button"), /override some components/);
});
