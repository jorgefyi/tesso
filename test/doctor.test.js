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

async function setup(...names) {
  const cwd = tempDir();
  const put = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true });
    fs.writeFileSync(path.join(cwd, name), text);
  };
  put("Cargo.toml", '[package]\nname = "demo"\n\n[package.metadata.fusor]\ntailwind = "web/app.css"\n\n[dependencies]\nfusor-core = "0.1.9"\n');
  put("src/lib.rs", "mod app;\n");
  put("src/app.rs", "struct App;\n");
  put("web/index.html", "<html>\n<head>\n</head>\n</html>\n");
  assert.equal((await tesso(cwd, "init")).code, 0);
  if (names.length) {
    const added = await tesso(cwd, "add", ...names, "--registry", registry);
    assert.equal(added.code, 0, added.err);
  }
  const read = (name) => fs.readFileSync(path.join(cwd, name), "utf8");
  return {
    cwd,
    put,
    read,
    change: (name, from, to) => {
      const next = read(name).replace(from, to);
      assert.notEqual(next, read(name), `${name} has no ${from}`);
      put(name, next);
    },
    doctor: (from = registry) => tesso(cwd, "doctor", "--registry", from),
  };
}

/** Doctor's report as `{ code, Errors, Warnings, OK }`. */
async function report(running) {
  const { code, out, err } = await running;
  assert.equal(err, "");
  const section = (title) => new RegExp(`^${title}:\\n((?: {2}.*\\n)+)`, "m").exec(out)?.[1] ?? "";
  return { code, errors: section("Errors"), warnings: section("Warnings"), ok: section("OK") };
}

test("doctor passes a healthy app and writes nothing", async () => {
  const app = await setup("input", "theme-toggle");
  const files = ["Cargo.toml", "src/lib.rs", "web/index.html", "web/app.css", "public/tesso.css", "public/tokens.css"];
  const before = files.map(app.read);
  const result = await report(app.doctor());
  assert.deepEqual([result.code, result.errors, result.warnings], [0, "", ""]);
  assert.match(result.ok, /3 up to date: input, button, theme-toggle/);
  assert.deepEqual(files.map(app.read), before);

  const empty = await report((await setup()).doctor("nowhere"));
  assert.deepEqual([empty.code, empty.warnings], [0, ""]);
  assert.match(empty.ok, /no components installed yet/);
});

test("doctor reports what breaks an app as errors", async () => {
  for (const [breakIt, message] of [
    [(app) => app.change("public/tokens.css", /--primary: [^;]+;/, "--primary: red;"), /--primary/],
    [(app) => fs.rmSync(path.join(app.cwd, "public/tokens.css")), /Missing public\/tokens\.css/],
    [(app) => app.put("tesso.config.json", "{"), /not valid JSON/],
    [(app) => app.change("Cargo.toml", '"HtmlInputElement"', '"Window"'), /does not enable these web-sys features for input: HtmlInputElement\./],
    [(app) => app.change("Cargo.toml", /web-sys.*\n/, ""), /web-sys features for input: Event, EventTarget, HtmlInputElement/],
    [(app) => app.change("Cargo.toml", "0.1.9", "0.1.2"), /input requires Fusor/],
    [(app) => app.change("Cargo.toml", /assets = .*\n/, ""), /no assets/],
    [(app) => fs.rmSync(path.join(app.cwd, "src/input.rs")), /input is missing src\/input\.rs/],
  ]) {
    const app = await setup("input");
    breakIt(app);
    const result = await report(app.doctor());
    assert.equal(result.code, 1, String(message));
    assert.match(result.errors, message);
  }
});

test("doctor only warns about what still works", async () => {
  for (const [change, message] of [
    [(app) => app.change("web/app.css", / {2}--color-(?:success|warning|info): .*\n/g, ""), /older version, without --color-success, --color-warning, --color-info/],
    [(app) => app.put("web/app.css", '@import "tailwindcss";\n'), /no Tesso theme bridge/],
    [(app) => app.change("Cargo.toml", /web-sys = .*/, "web-sys.workspace = true"), /inherited from the workspace.*for input, button, theme-toggle: Event/],
    [(app) => app.change("web/index.html", /.*tokens\.css.*\n/, ""), /does not link public\/tokens\.css/],
    [(app) => app.change("web/index.html", /.*tesso\.css.*\n/, ""), /does not link tesso\.css/],
    [(app) => app.change("web/index.html", /<script>[\s\S]*<\/script>/, ""), /missing the theme-toggle script/],
  ]) {
    const app = await setup("input", "theme-toggle");
    change(app);
    const result = await report(app.doctor());
    assert.deepEqual([result.code, result.errors], [0, ""], String(message));
    assert.match(result.warnings, message);
  }
  const local = await setup("input");
  local.change("Cargo.toml", /web-sys = \{.*(features = .*\]) \}/, "web-sys.workspace = true\nweb-sys.$1");
  assert.deepEqual((await report(local.doctor())).warnings, "");
});

test("doctor tells old components from edited ones", async () => {
  const app = await setup("badge", "alert");
  const next = tempDir();
  for (const name of ["badge", "alert"]) {
    const item = JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
    const file = item.files.find(({ target }) => target === `src/${name}.rs`);
    item.history[file.target] = [fingerprint(file.content)];
    file.content += "// next\n";
    fs.writeFileSync(path.join(next, `${name}.json`), JSON.stringify(item));
  }
  app.put("src/alert.rs", "// mine\n");
  const result = await report(app.doctor(next));
  assert.equal(result.code, 0);
  assert.match(result.warnings, /1 old: badge\. Run tesso update/);
  assert.match(result.ok, /1 edited or different from the registry: alert \(src\/alert\.rs\)/);
});

test("doctor still checks the app when the registry is out of reach", async () => {
  const app = await setup("badge");
  const away = await report(app.doctor("http://127.0.0.1:9/r/"));
  assert.equal(away.code, 0);
  assert.match(away.warnings, /Components were not checked\. Could not reach the registry/);
  app.put("public/tokens.css", "");
  const broken = await report(app.doctor("http://127.0.0.1:9/r/"));
  assert.equal(broken.code, 1);
  assert.match(broken.errors, /missing :root/);
});
