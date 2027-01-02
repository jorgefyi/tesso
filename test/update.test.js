import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { fingerprint } from "../src/history.js";
import { capture, tempDir } from "../test-support/helpers.js";

const registry = path.resolve(import.meta.dirname, "../registry");

async function tesso(cwd, ...args) {
  const io = capture();
  const code = await run([...args, "--cwd", cwd], io);
  return { code, out: io.text(), err: io.error() };
}

/** An app with the named components, and a registry copy whose files can be moved on to a next version. */
async function setup(...names) {
  const [cwd, next] = [tempDir(), tempDir()];
  const put = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true });
    fs.writeFileSync(path.join(cwd, name), text);
  };
  put("src/lib.rs", "mod app;\n");
  put("src/app.rs", "struct App;\n");
  put("web/index.html", "<html>\n<head>\n</head>\n</html>\n");
  assert.equal((await tesso(cwd, "init")).code, 0);
  const added = await tesso(cwd, "add", ...names, "--registry", registry);
  assert.equal(added.code, 0, added.err);
  fs.cpSync(registry, next, { recursive: true });
  const release = (name, change) => {
    const file = path.join(next, `${name}.json`);
    const item = JSON.parse(fs.readFileSync(file, "utf8"));
    change(item);
    fs.writeFileSync(file, JSON.stringify(item));
  };
  return { cwd, next, put, release, read: (name) => fs.readFileSync(path.join(cwd, name), "utf8") };
}

const bump = (target) => (item) => {
  item.files.find((file) => file.target === target).content += "// next\n";
};

test("update replaces old copies, keeps edited ones, and names both", async () => {
  const app = await setup("button", "card", "alert", "badge");
  for (const [name, file] of [["button", "src/button.rs"], ["card", "src/card.rs"], ["badge", "src/badge.rs"]]) app.release(name, bump(file));
  app.release("badge", (item) => { item.css.content = item.css.content.replace("}", "/* next */ }"); });
  // Git can check files out with CRLF. That is not an edit.
  app.put("src/button.rs", app.read("src/button.rs").replaceAll("\n", "\r\n"));
  app.put("web/components/card.html", "<!-- mine -->\n");
  app.put("public/tesso.css", app.read("public/tesso.css").replace("/* tesso:badge */", "/* tesso:badge */\n/* mine */"));
  const card = app.read("src/card.rs");
  const imports = app.read("src/app.rs");

  const preview = await tesso(app.cwd, "update", "--diff", "--registry", app.next);
  assert.match(preview.out, /would update: button, badge\n {2}would write src\/button\.rs, src\/badge\.rs\n/);
  assert.match(preview.out, /^\+\/\/ next$/m);
  assert.doesNotMatch(app.read("src/button.rs"), /next/);

  const { code, out, err } = await tesso(app.cwd, "update", "--registry", app.next);
  assert.equal(code, 0, err);
  assert.match(out, /updated: button, badge\n {2}wrote src\/button\.rs, src\/badge\.rs\n/);
  assert.match(out, /up to date: alert/);
  assert.match(out, /kept card \(you edited web\/components\/card\.html\)/);
  assert.match(out, /kept badge \(you edited its styles in public\/tesso\.css\)/);
  assert.match(app.read("src/button.rs"), /next\r\n$/);
  // One version's HTML and Rust stay together, so an edit to either holds both.
  assert.equal(app.read("src/card.rs"), card);
  assert.match(app.read("public/tesso.css"), /\/\* mine \*\//);
  assert.equal(app.read("src/app.rs"), imports);

  assert.doesNotMatch((await tesso(app.cwd, "update", "--registry", app.next)).out, /updated|wrote/);
});

test("update writes a file or component that a new version starts to need", async () => {
  const app = await setup("badge");
  app.release("badge", (item) => {
    item.files.push({ target: "src/extra.rs", content: "// extra\n" });
    item.rustModules.push({ module: "extra" });
    item.dependencies.push("separator");
  });
  const { code, err } = await tesso(app.cwd, "update", "badge", "--registry", app.next);
  assert.equal(code, 0, err);
  assert.equal(app.read("src/extra.rs"), "// extra\n");
  assert.match(app.read("src/lib.rs"), /^mod extra;$/m);
  assert.match(app.read("public/tesso.css"), /tesso:separator/);
});

test("a shared file is updated once, for every component that ships it", async () => {
  const app = await setup("input", "textarea");
  for (const name of ["input", "textarea"]) app.release(name, bump("src/control.rs"));
  assert.match((await tesso(app.cwd, "update", "--diff", "--registry", app.next)).out, /would update: input, textarea\n/);
  const { out } = await tesso(app.cwd, "update", "--registry", app.next);
  assert.match(out, /updated: input, textarea\n/);
  assert.equal(out.match(/src\/control\.rs/g).length, 1);
  assert.doesNotMatch(out, /kept/);
});

test("update leaves what it cannot place, and says why", async () => {
  const app = await setup("separator", "alert");
  app.release("separator", (item) => { delete item.history; bump("src/separator.rs")(item); });
  fs.rmSync(path.join(app.next, "alert.json"));
  const { code, out } = await tesso(app.cwd, "update", "--registry", app.next);
  assert.equal(code, 0);
  assert.match(out, /kept alert \(not in this registry\)/);
  assert.match(out, /kept separator \(differs from the registry: src\/separator\.rs\)/);

  for (const file of ["src/separator.rs", "web/components/separator.html"]) fs.rmSync(path.join(app.cwd, file));
  assert.match((await tesso(app.cwd, "update", "separator", "--registry", app.next)).out, /kept separator \(its files are not where/);
  assert.equal(fs.existsSync(path.join(app.cwd, "src/separator.rs")), false);

  assert.match((await tesso(app.cwd, "update", "card", "--registry", registry)).err, /Not in this app: card/);
  assert.match((await tesso(app.cwd, "update", "--force", "--registry", registry)).err, /never overwrites your edits/);
});

test("add tells an old copy from an edited one", async () => {
  const app = await setup("button");
  app.release("button", bump("src/button.rs"));
  assert.match((await tesso(app.cwd, "add", "button", "--registry", app.next)).out, /skipped src\/button\.rs \(an older version you have not edited; run tesso update button\)/);
  app.put("src/button.rs", "// mine\n");
  assert.match((await tesso(app.cwd, "add", "button", "--registry", app.next)).out, /skipped src\/button\.rs \(it differs/);
});

test("the registry remembers every version it ships", () => {
  for (const name of fs.readdirSync(registry).filter((file) => file.endsWith(".json"))) {
    const item = JSON.parse(fs.readFileSync(path.join(registry, name), "utf8"));
    for (const [key, text] of [...item.files.map(({ target, content }) => [target, content]), ["css", item.css.content]]) {
      assert.ok(item.history[key].includes(fingerprint(text)), `${name} ${key}`);
    }
  }
  // Button as 0.5.0 shipped it.
  assert.ok(JSON.parse(fs.readFileSync(path.join(registry, "button.json"), "utf8")).history["src/button.rs"].includes("a184304f8954"));
});
