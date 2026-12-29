import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { fingerprint } from "../src/history.js";
import { capture, tempDir } from "../test-support/helpers.js";
import { PACKAGE_VERSION } from "../src/constants.js";

const repo = path.resolve(import.meta.dirname, "..");
const registry = path.join(repo, "registry");

function componentFile(name, target) {
  const item = JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
  const file = item.files.find((entry) => entry.target === target);
  return file.content.endsWith("\n") ? file.content : `${file.content}\n`;
}

async function app() {
  const cwd = tempDir();
  fs.writeFileSync(path.join(cwd, "Cargo.toml"), '[package]\nname = "demo"\nedition = "2021"\n\n[dependencies]\nwasm-bindgen = "=0.2.117"\n');
  fs.mkdirSync(path.join(cwd, "src"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "src/lib.rs"), "mod app;\n");
  fs.writeFileSync(path.join(cwd, "src/app.rs"), "use fusor::prelude::*;\nstruct App;\n");
  fs.mkdirSync(path.join(cwd, "web"), { recursive: true });
  fs.writeFileSync(
    path.join(cwd, "web/index.html"),
    '<!doctype html><html><head><link rel="stylesheet" href="/tokens.css" /></head><body></body></html>\n',
  );
  const io = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], io), 0, io.error());
  return cwd;
}

test("add writes component files and skips a file that differs", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "button", "card", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  assert.match(io.text(), new RegExp(registry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(
    fs.readFileSync(path.join(cwd, "web/components/button.html"), "utf8"),
    componentFile("button", "web/components/button.html"),
  );
  assert.equal(fs.readFileSync(path.join(cwd, "src/button.rs"), "utf8"), componentFile("button", "src/button.rs"));
  assert.match(fs.readFileSync(path.join(cwd, "public/tesso.css"), "utf8"), /@layer components/);
  assert.match(fs.readFileSync(path.join(cwd, "src/lib.rs"), "utf8"), /mod button;/);
  assert.match(fs.readFileSync(path.join(cwd, "src/app.rs"), "utf8"), /use crate::button::Button;/);
  assert.match(fs.readFileSync(path.join(cwd, "web/index.html"), "utf8"), /href="\/tesso.css"/);
  assert.match(io.text(), /wrote /);

  fs.writeFileSync(path.join(cwd, "web/components/button.html"), "<!-- local edit -->\n");
  const again = capture();
  assert.equal(await run(["add", "button", "--registry", registry, "--cwd", cwd], again), 0, again.error());
  assert.match(again.text(), /skipped web\/components\/button.html/);
  assert.match(again.text(), /--force/);
  assert.equal(fs.readFileSync(path.join(cwd, "web/components/button.html"), "utf8"), "<!-- local edit -->\n");

  const preview = capture();
  assert.equal(await run(["add", "button", "--diff", "--registry", registry, "--cwd", cwd], preview), 0, preview.error());
  assert.match(preview.text(), /--- web\/components\/button.html/);
  assert.match(preview.text(), /-<\!-- local edit -->/);
  assert.equal(fs.readFileSync(path.join(cwd, "web/components/button.html"), "utf8"), "<!-- local edit -->\n");

  const overwrite = capture();
  assert.equal(await run(["add", "button", "--force", "--registry", registry, "--cwd", cwd], overwrite), 0, overwrite.error());
  assert.equal(
    fs.readFileSync(path.join(cwd, "web/components/button.html"), "utf8"),
    componentFile("button", "web/components/button.html"),
  );
});

test("add rejects an unknown component", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "slider", "--registry", registry, "--cwd", cwd], io), 1);
  assert.match(io.error(), /Unknown component slider/);
  assert.equal(fs.existsSync(path.join(cwd, "src/slider.rs")), false);
});

test("add dialog also installs its button dependency", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "dialog", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  assert.equal(fs.existsSync(path.join(cwd, "src/dialog.rs")), true);
  assert.equal(fs.existsSync(path.join(cwd, "src/dialog_a11y.rs")), true);
  assert.equal(fs.existsSync(path.join(cwd, "src/button.rs")), true);
  const cargo = fs.readFileSync(path.join(cwd, "Cargo.toml"), "utf8");
  for (const feature of [
    "Window",
    "Document",
    "Element",
    "HtmlElement",
    "Node",
    "Event",
    "EventTarget",
    "HtmlDialogElement",
    "DomTokenList",
  ]) {
    assert.match(cargo, new RegExp(`"${feature}"`));
  }
});

test("add refuses a component that needs a newer tesso-ui", async () => {
  const cwd = await app();
  const folder = tempDir();
  const button = JSON.parse(fs.readFileSync(path.join(registry, "button.json"), "utf8"));
  button.tessoUi = "9.0.0";
  fs.writeFileSync(path.join(folder, "button.json"), `${JSON.stringify(button)}\n`);
  const io = capture();
  assert.equal(await run(["add", "button", "--registry", folder, "--cwd", cwd], io), 1);
  assert.match(io.error(), /button requires tesso-ui 9\.0\.0 or newer/);
  assert.match(io.error(), new RegExp(`This CLI is ${PACKAGE_VERSION.replaceAll(".", "\\.")}`));
  assert.equal(fs.existsSync(path.join(cwd, "src/button.rs")), false);
});

test("add writes nothing when a registry file targets a path outside the project", async () => {
  const cwd = await app();
  const folder = tempDir();
  const outside = path.join(path.dirname(cwd), "escaped.txt");
  const button = JSON.parse(fs.readFileSync(path.join(registry, "button.json"), "utf8"));
  const before = fs.readdirSync(cwd, { recursive: true }).sort();
  for (const target of ["../escaped.txt", "src/../../escaped.txt", "..\\escaped.txt", "/escaped.txt", ""]) {
    for (const [change, message] of [
      [{ files: [...button.files, { target, content: "x" }] }, /target must stay inside the project/],
      [{ css: { ...button.css, target } }, /css target or marker is invalid/],
    ]) {
      fs.writeFileSync(path.join(folder, "button.json"), JSON.stringify({ ...button, ...change }));
      const io = capture();
      assert.equal(await run(["add", "button", "--force", "--registry", folder, "--cwd", cwd], io), 1, target);
      assert.match(io.error(), message, target);
      assert.equal(fs.existsSync(outside), false, target);
      assert.deepEqual(fs.readdirSync(cwd, { recursive: true }).sort(), before, target);
    }
  }
});

test("add fails clearly when the registry cannot be reached", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "button", "--registry", "http://127.0.0.1:9/r/", "--cwd", cwd], io), 1);
  assert.match(io.error(), /Could not reach the registry at http:\/\/127\.0\.0\.1:9\/r\/button\.json/);
  assert.equal(fs.existsSync(path.join(cwd, "src/button.rs")), false);
});

test("list prints the built-in components", async () => {
  const io = capture();
  assert.equal(await run(["list", "--registry", registry, "--cwd", repo], io), 0, io.error());
  assert.match(io.text(), /button/);
  assert.match(io.text(), /card/);
  assert.match(io.text(), /dialog/);
  assert.match(io.text(), /theme-toggle/);
  assert.match(io.text(), /input/);
  assert.match(io.text(), /spinner/);
  assert.match(io.text(), /select/);
  assert.match(io.text(), /toast/);
  assert.match(io.text(), /skeleton/);
});

test("add theme-toggle also installs button and theme helpers", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "theme-toggle", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  assert.equal(fs.existsSync(path.join(cwd, "src/theme.rs")), true);
  assert.equal(fs.existsSync(path.join(cwd, "src/theme_toggle.rs")), true);
  assert.equal(fs.existsSync(path.join(cwd, "src/button.rs")), true);
  assert.match(fs.readFileSync(path.join(cwd, "src/lib.rs"), "utf8"), /mod theme;/);
  assert.match(fs.readFileSync(path.join(cwd, "src/lib.rs"), "utf8"), /mod theme_toggle;/);
  assert.match(fs.readFileSync(path.join(cwd, "src/app.rs"), "utf8"), /use crate::theme_toggle::ThemeToggle;/);
  assert.doesNotMatch(fs.readFileSync(path.join(cwd, "src/app.rs"), "utf8"), /use crate::theme::/);
  const cargo = fs.readFileSync(path.join(cwd, "Cargo.toml"), "utf8");
  for (const feature of ["Window", "Document", "Element", "DomTokenList", "Storage"]) {
    assert.match(cargo, new RegExp(`"${feature}"`));
  }
});

test("add tabs and radio-group declare every module they copy", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "tabs", "radio-group", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  const lib = fs.readFileSync(path.join(cwd, "src/lib.rs"), "utf8");
  const appRs = fs.readFileSync(path.join(cwd, "src/app.rs"), "utf8");
  for (const [module, type] of [
    ["tab_list", "TabList"],
    ["tab", "Tab"],
    ["tab_panel", "TabPanel"],
    ["radio_group", "RadioGroup"],
    ["radio", "Radio"],
  ]) {
    assert.match(lib, new RegExp(`^mod ${module};$`, "m"));
    assert.ok(appRs.includes(`use crate::${module}::${type};`), module);
    assert.equal(fs.existsSync(path.join(cwd, `src/${module}.rs`)), true, module);
    assert.equal(fs.existsSync(path.join(cwd, `web/components/${module}.html`)), true, module);
  }
  const css = fs.readFileSync(path.join(cwd, "public/tesso.css"), "utf8");
  assert.match(css, /\/\* tesso:tabs \*\//);
  assert.match(css, /\/\* tesso:radio-group \*\//);
  assert.match(fs.readFileSync(path.join(cwd, "Cargo.toml"), "utf8"), /"KeyboardEvent"/);
});

test("add imports only the names the page does not have yet", async () => {
  const both = ["use crate::toaster::ToastQueue;", "use crate::toaster::Toaster;"];
  for (const [before, added] of [
    ["", ["use crate::toaster::{ToastQueue, Toaster};"]],
    ["use crate::toaster::Toaster;\n", [both[0]]],
    ["use crate::toaster::ToastQueue;\n", [both[1]]],
    [`${both.join("\n")}\n`, []],
    ["use crate::toaster::{Toaster, ToastQueue};\n", []],
  ]) {
    const cwd = await app();
    const file = path.join(cwd, "src/app.rs");
    fs.writeFileSync(file, `use fusor::prelude::*;\n${before}struct App;\n`);
    for (let runs = 0; runs < 2; runs += 1) {
      const io = capture();
      assert.equal(await run(["add", "toast", "--registry", registry, "--cwd", cwd], io), 0, io.error());
      const expected = ["use crate::toast::Toast;", ...added].map((line) => `${line}\n`).join("");
      assert.equal(fs.readFileSync(file, "utf8"), `use fusor::prelude::*;\n${before}${expected}struct App;\n`, before);
    }
  }
});

test("add copies live.rs once for the components that share it", async () => {
  const cwd = await app();
  const io = capture();
  assert.equal(await run(["add", "button", "input", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  assert.equal(fs.readFileSync(path.join(cwd, "src/live.rs"), "utf8"), componentFile("input", "src/live.rs"));
  assert.equal(fs.readFileSync(path.join(cwd, "src/lib.rs"), "utf8").match(/^mod live;$/gm).length, 1);
  assert.doesNotMatch(io.text(), /skipped/);
});

test("stylesheet links follow the app's base-path", async () => {
  const cwd = await app();
  const cargo = path.join(cwd, "Cargo.toml");
  fs.writeFileSync(cargo, fs.readFileSync(cargo, "utf8").replace("[package.metadata.fusor]\n", '[package.metadata.fusor]\nbase-path = "/editor/"\n'));
  const page = path.join(cwd, "web/index.html");
  fs.writeFileSync(page, fs.readFileSync(page, "utf8").replace("/tokens.css", "/editor/tokens.css"));
  const io = capture();
  for (const name of ["button", "input"]) {
    assert.equal(await run(["add", name, "--registry", registry, "--cwd", cwd], io), 0, io.error());
  }
  assert.deepEqual(fs.readFileSync(page, "utf8").match(/href="[^"]+"/g), ['href="/editor/tokens.css"', 'href="/editor/tesso.css"']);
  assert.equal(await run(["init", "--cwd", cwd], io), 0, io.error());
  assert.equal(fs.readFileSync(page, "utf8").match(/<link/g).length, 2);
});

test("add ends with the docs of what was added, for the Tesso registry only", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => new Response(fs.readFileSync(path.join(registry, path.basename(String(url))))));
  const cwd = await app();
  const add = async (...args) => {
    const io = capture();
    assert.equal(await run(["add", ...args, "--cwd", cwd], io), 0, io.error());
    return io.text();
  };
  assert.doesNotMatch(await add("table", "--diff"), /How to use/);
  const text = await add("table", "badge");
  assert.match(text, /How to use:\n  https:\/\/tesso\.fyi\/docs\/table\n  https:\/\/tesso\.fyi\/docs\/badge\n/);
  assert.doesNotMatch(text, /Button|Dialog/);
  assert.equal(text.match(/updated src\/lib\.rs/g).length, 1);
  assert.match(await add("menu"), /docs\/menu\n\nDependencies changed\. Run `fusor install`/);
  assert.doesNotMatch(await add("table", "--registry", registry), /tesso\.fyi\/docs/);
});

test("add brings an old shared file up to date, but not an edited one", async () => {
  const cwd = await app();
  const folder = tempDir();
  const live = componentFile("button", "src/live.rs");
  const old = "// live.rs as an earlier version shipped it\n";
  for (const name of ["button", "link"]) {
    const item = JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
    item.files.find((file) => file.target === "src/live.rs").content = live;
    item.history["src/live.rs"] = [fingerprint(old), fingerprint(live)];
    fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(item));
  }
  const add = async (...args) => {
    const io = capture();
    assert.equal(await run(["add", ...args, "--registry", folder, "--cwd", cwd], io), 0, io.error());
    return io.text();
  };
  const file = path.join(cwd, "src/live.rs");
  await add("button");
  fs.writeFileSync(file, old);

  const preview = await add("link", "--diff");
  assert.match(preview, /would update src\/live\.rs/);
  assert.match(preview, /^-\/\/ live\.rs as an earlier version/m);
  assert.equal(fs.readFileSync(file, "utf8"), old);

  assert.match(await add("link"), /wrote [^\n]*src\/live\.rs/);
  assert.equal(fs.readFileSync(file, "utf8"), live);

  fs.writeFileSync(file, "// mine\n");
  assert.match(await add("link"), /skipped src\/live\.rs \(it differs/);
  assert.equal(fs.readFileSync(file, "utf8"), "// mine\n");
});

test("add --diff names every file it would change and writes nothing", async () => {
  const cwd = await app();
  const snapshot = () =>
    fs.readdirSync(cwd, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name))
      .sort()
      .map((file) => [file, fs.readFileSync(file, "utf8")]);
  const before = snapshot();
  const io = capture();
  assert.equal(await run(["add", "theme-toggle", "input", "--diff", "--registry", registry, "--cwd", cwd], io), 0, io.error());
  for (const line of [
    /^ {2}would update src\/lib\.rs$/m,
    /^ {2}would update src\/app\.rs$/m,
    /^ {2}would enable web-sys features: .*Storage/m,
    /^ {2}would add the theme-toggle script to web\/index\.html$/m,
    /^ {2}would add a link to \/tesso\.css to web\/index\.html$/m,
  ]) assert.match(io.text(), line);
  assert.doesNotMatch(io.text(), /Dependencies changed/);
  assert.equal(io.text().match(/would write src\/live\.rs/g).length, 1);
  assert.deepEqual(snapshot(), before);
});
