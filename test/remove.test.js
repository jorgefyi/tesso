import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { capture, tempDir } from "../test-support/helpers.js";

const registry = path.resolve(import.meta.dirname, "../registry");

async function tesso(cwd, ...args) {
  const io = capture();
  const code = await run([...args, "--cwd", cwd], io);
  return { code, out: io.text(), err: io.error() };
}

async function setup(...names) {
  const cwd = tempDir();
  const at = (name) => path.join(cwd, name);
  const put = (name, text) => {
    fs.mkdirSync(path.dirname(at(name)), { recursive: true });
    fs.writeFileSync(at(name), text);
  };
  put("Cargo.toml", '[package]\nname = "demo"\n\n[dependencies]\n');
  put("src/lib.rs", "mod app;\n");
  put("src/app.rs", "use fusor::prelude::*;\nstruct App;\n");
  put("web/index.html", "<html>\n<head>\n</head>\n</html>\n");
  assert.equal((await tesso(cwd, "init")).code, 0);
  const added = await tesso(cwd, "add", ...names, "--registry", registry);
  assert.equal(added.code, 0, added.err);
  return {
    put,
    read: (name) => fs.readFileSync(at(name), "utf8"),
    has: (name) => fs.existsSync(at(name)),
    remove: (...args) => tesso(cwd, "remove", ...args, "--registry", registry),
  };
}

const ok = (result) => {
  assert.equal(result.code, 0, result.err);
  return result.out;
};
const refused = (result, message) => {
  assert.equal(result.code, 1, result.out);
  assert.match(result.err, message);
};

test("remove undoes what add did", async () => {
  const app = await setup("separator");
  const before = Object.fromEntries(["src/lib.rs", "src/app.rs", "public/tesso.css"].map((name) => [name, app.read(name)]));
  const both = await setup("separator", "input");
  const out = ok(await both.remove("input"));
  for (const [name, text] of Object.entries(before)) assert.equal(both.read(name), text, name);
  for (const name of ["src/input.rs", "web/components/input.html", "src/live.rs", "src/control.rs"]) assert.equal(both.has(name), false, name);
  assert.equal(both.has("src/separator.rs"), true);
  assert.match(out, /left these web-sys features in Cargo\.toml.*HtmlInputElement/);
  assert.match(both.read("Cargo.toml"), /HtmlInputElement/);

  ok(await both.remove("separator"));
  assert.equal(both.read("public/tesso.css"), "");
  assert.equal(both.read("src/lib.rs"), "mod app;\n");
  assert.equal(both.read("src/app.rs"), "use fusor::prelude::*;\nstruct App;\n");
});

test("remove keeps the user's own CSS, declarations, and line endings", async () => {
  const app = await setup("badge", "alert");
  app.put("public/tesso.css", `.a {}\n\n${app.read("public/tesso.css")}\n.b {}\n`.replaceAll("\n", "\r\n"));
  app.put("src/lib.rs", "mod app;\n/// Mine.\n#[allow(dead_code)]\npub(crate) mod badge; // tesso\nmod badges;\nmod alert;\n");
  ok(await app.remove("badge", "alert"));
  assert.equal(app.read("public/tesso.css"), ".a {}\r\n\r\n.b {}\r\n");
  assert.equal(app.read("src/lib.rs"), "mod app;\nmod badges;\n");
});

test("remove rejects missing names, unknown components, and --diff", async () => {
  const app = await setup("badge");
  refused(await app.remove(), /Name at least one/);
  refused(await app.remove("badge", "card"), /Not in this app: card/);
  refused(await app.remove("badge", "--diff"), /no --diff/);
  assert.equal(app.has("src/badge.rs"), true);
});

test("remove refuses a component another one needs", async () => {
  const app = await setup("dialog");
  refused(await app.remove("button"), /button is needed by dialog/);
  assert.equal(app.has("src/button.rs"), true);
  ok(await app.remove("button", "dialog"));
  for (const name of ["src/button.rs", "src/dialog.rs", "src/dialog_a11y.rs", "src/live.rs"]) assert.equal(app.has(name), false, name);
});

test("remove refuses a component that a template or module still uses", async () => {
  const app = await setup("button", "table");
  app.put("web/page.html", '<!-- <Table> -->\n<Button\n  size="sm">Go</Button>\n<SortHeaders></SortHeaders>\n');
  refused(await app.remove("button"), /button is still used in web\/page\.html/);
  app.put("web/page.html", "<button>Go</button>\n");
  for (const use of ["use crate::button::Button;", "use crate::{\n    app::{App, Page},\n    button::Button,\n};", 'const A: &str = "/*"; type B = crate::button::Button; // */']) {
    app.put("src/views/page.rs", use);
    refused(await app.remove("button"), /button is still used in src\/views\/page\.rs/);
  }
  assert.equal(app.has("src/button.rs"), true);
  app.put("src/views/page.rs", "// use crate::button::Button;\nuse crate::buttons::X;\n");
  ok(await app.remove("button", "table"));
});

test("remove names an import it could not take out of app.rs", async () => {
  const app = await setup("badge", "alert");
  const source = "use crate::{alert::Alert, badge::Badge};\nstruct App;\n";
  app.put("src/app.rs", source);
  assert.match(ok(await app.remove("badge")), /src\/app\.rs still refers to badge\./);
  assert.equal(app.read("src/app.rs"), source);
});

test("remove refuses a component that the code of app.rs or lib.rs still uses", async () => {
  const app = await setup("toast", "table");
  const original = app.read("src/app.rs");
  const kept = ["src/app.rs", "src/lib.rs", "src/toast.rs", "src/toaster.rs", "src/table.rs", "src/sort_header.rs", "public/tesso.css"];
  const refuses = async (name, label, text) => {
    app.put(label, text);
    const before = kept.filter(app.has).map(app.read);
    refused(await app.remove(name), new RegExp(`${name} is still used in ${label.replace(".", "\\.")}\\n`));
    assert.deepEqual(kept.filter(app.has).map(app.read), before);
  };
  const withBody = (body) => original.replace("struct App;", () => body);
  await refuses("table", "src/app.rs", withBody("struct App { sort: Signal<Sort> }"));
  await refuses("toast", "src/app.rs", withBody('const A: &str = "/*";\nstruct App { toasts: crate::toaster::ToastQueue } // */'));
  await refuses("toast", "src/app.rs", withBody("struct App { toasts: ToastQueue }"));
  assert.match(ok(await app.remove("toast", "--force")), /removed .*src\/toaster\.rs/);
  assert.equal(app.has("src/toaster.rs"), false);

  app.put("src/app.rs", original);
  const lib = app.read("src/lib.rs");
  await refuses("table", "src/lib.rs", `${lib}fn sort() -> sort_header::Sort { todo!() }\n`);
  app.put("src/lib.rs", lib);
  app.put("src/app.rs", withBody('// Table\n/* Sort */\nconst A: &str = "Table";\nstruct App { page: Route::Table, tables: SortedTables }'));
  ok(await app.remove("table"));
});

test("remove refuses edited files and styles without --force", async () => {
  const app = await setup("badge", "alert");
  app.put("src/badge.rs", "// mine\n");
  app.put("public/tesso.css", app.read("public/tesso.css").replace("/* tesso:alert */", "/* tesso:alert */\n/* mine */"));
  app.put("web/page.html", "<Badge></Badge>\n");
  refused(await app.remove("badge", "alert"), /you edited src\/badge\.rs\n {2}you edited the alert styles in public\/tesso\.css\nPass --force/);
  assert.equal(app.read("src/badge.rs"), "// mine\n");
  ok(await app.remove("badge", "alert", "--force"));
  assert.equal(app.has("src/badge.rs"), false);
  assert.equal(app.read("public/tesso.css"), "");
});

test("remove keeps shared files while anything uses them", async () => {
  const app = await setup("button", "input");
  assert.match(ok(await app.remove("input")), /kept src\/live\.rs/);
  assert.equal(app.has("src/live.rs"), true);
  assert.equal(app.has("src/control.rs"), false);
  assert.match(app.read("src/lib.rs"), /^mod live;$/m);
  app.put("src/app.rs", `use crate::live::Live;\n${app.read("src/app.rs")}`);
  ok(await app.remove("button", "--force"));
  assert.equal(app.has("src/live.rs"), true);
  assert.match(app.read("src/lib.rs"), /^mod live;$/m);

  // control.rs reads live.rs, so keeping one keeps the other.
  const chained = await setup("input");
  chained.put("src/mine.rs", "use crate::control::ControlAttrs;\n");
  ok(await chained.remove("input"));
  for (const name of ["src/control.rs", "src/live.rs"]) assert.equal(chained.has(name), true, name);
});

test("remove says the theme script stays in the page", async () => {
  const app = await setup("theme-toggle");
  assert.match(ok(await app.remove("theme-toggle")), /left the theme-toggle script in the head of web\/index\.html/);
  assert.match(app.read("web/index.html"), /localStorage\.getItem/);
  assert.equal(app.has("src/theme.rs"), false);
  assert.equal(app.has("src/button.rs"), true);
});
