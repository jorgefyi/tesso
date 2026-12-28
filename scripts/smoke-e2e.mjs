/**
 * End-to-end smoke test: a new Fusor app, every component in registry/, and a real Wasm build.
 * The CLI and the registry come from this repo, so nothing is read from npm or tesso.fyi.
 *
 *   node scripts/smoke-e2e.mjs [--fusor 0.1.7|0.1.11] [--check-only] [--keep]
 *
 * --fusor       Exact Fusor version to pin. Default 0.1.11.
 * --check-only  Run `cargo check` for wasm32 instead of `fusor install` and `fusor build`.
 *               The Fusor CLI refuses a pin that is not its own version. This does not need the CLI.
 * --keep        Keep the temp app.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const root = path.resolve(import.meta.dirname, "..");
const registry = path.join(root, "registry");
const WASM = "wasm32-unknown-unknown";
/** An app in this repo whose Cargo.lock already resolves each supported Fusor version. */
const LOCKS = { "0.1.7": "examples/counter-themed/Cargo.lock", "0.1.11": "site/Cargo.lock" };
const REMOVED = ["badge", "separator"];

const cargoToml = (fusor) => `[package]
name = "tesso-smoke"
version = "0.1.0"
edition = "2024"
rust-version = "1.85"
publish = false

[workspace]

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
fusor-core = { version = "=${fusor}", features = ["dom"] }
fusor-components = { version = "=${fusor}", features = ["browser"] }
wasm-bindgen = "=0.2.117"

[build-dependencies]
fusor-build = { version = "=${fusor}" }

# The page uses no components, so rustc would call all of them unused.
[lints.rust]
unused = "allow"

[package.metadata.fusor]
entry = "web/index.html"
output = "dist"
base-path = "/"
`;

const APP_RS = `use fusor::prelude::*;

struct App;

fusor::template!("web/index.html");
`;

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Smoke</title>
  </head>
  <body>
    <App state="{{ App }}">
      <main>Smoke</main>
    </App>
  </body>
</html>
`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function writeApp(app, fusor) {
  const files = {
    "Cargo.toml": cargoToml(fusor),
    "src/lib.rs": "mod app;\n",
    "src/app.rs": APP_RS,
    "web/index.html": INDEX_HTML,
  };
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(app, name)), { recursive: true });
    fs.writeFileSync(path.join(app, name), text);
  }
  // Cargo swaps the lock's root package for this one and keeps the resolved versions.
  fs.copyFileSync(path.join(root, LOCKS[fusor]), path.join(app, "Cargo.lock"));
  for (const name of ["build.rs", "rust-toolchain.toml"]) {
    fs.copyFileSync(path.join(root, "site", name), path.join(app, name));
  }
}

/** Run a command in the app and fail unless it exits 0. Returns its stdout when captured. */
function run(app, label, command, args, { capture = false } = {}) {
  console.log(`\n> ${label}`);
  const result = spawnSync(command, args, { cwd: app, encoding: "utf8", stdio: capture ? "pipe" : "inherit" });
  if (capture) process.stdout.write(`${result.stdout ?? ""}${result.stderr ?? ""}`);
  if (result.error) throw new Error(`${label} did not start: ${result.error.message}`);
  assert(result.status === 0, `${label} exited with ${result.status ?? result.signal}.`);
  return result.stdout;
}

function smoke(app, { fusor, checkOnly }) {
  const tesso = (...args) =>
    run(app, `tesso ${args.join(" ")}`, process.execPath, [path.join(root, "bin/tesso.js"), ...args, "--cwd", app], { capture: true });
  const names = fs
    .readdirSync(registry)
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.basename(file, ".json"))
    .sort();
  assert(names.length > 0, "registry/ has no components.");

  writeApp(app, fusor);
  tesso("init");
  tesso("add", ...names, "--registry", registry);
  assert(!/^warning:/m.test(tesso("check")), "tesso check printed warnings.");
  const report = tesso("doctor", "--registry", registry);
  assert(report.includes(`${names.length} up to date:`), `tesso doctor did not find all ${names.length} components up to date.`);

  if (checkOnly) run(app, `cargo check --target ${WASM}`, "cargo", ["check", "--target", WASM]);
  else {
    // init adds tesso-ui to package.json, and Fusor then wants a package-lock.json from npm.
    // This version may not be published yet, and the build does not use it.
    fs.rmSync(path.join(app, "package.json"));
    run(app, "fusor install", "fusor", ["install"]);
    run(app, "fusor build", "fusor", ["build"]);
    assert(fs.existsSync(path.join(app, "dist/index.html")), "fusor build wrote no dist/index.html.");
  }

  tesso("remove", ...REMOVED, "--registry", registry);
  for (const name of REMOVED) assert(!fs.existsSync(path.join(app, `src/${name}.rs`)), `src/${name}.rs is still there after tesso remove.`);
  tesso("doctor", "--registry", registry);
  return names.length;
}

function main() {
  const { values } = parseArgs({
    options: {
      fusor: { type: "string", default: "0.1.11" },
      "check-only": { type: "boolean", default: false },
      keep: { type: "boolean", default: false },
    },
  });
  const { fusor, keep, "check-only": checkOnly } = values;
  assert(Object.hasOwn(LOCKS, fusor), `--fusor must be one of ${Object.keys(LOCKS).join(", ")}.`);

  const app = fs.mkdtempSync(path.join(os.tmpdir(), "tesso-smoke-"));
  try {
    const count = smoke(app, { fusor, checkOnly });
    console.log(`\nPASS: ${count} components on Fusor =${fusor} (${checkOnly ? "cargo check" : "fusor build"}), then tesso remove ${REMOVED.join(" ")}.`);
  } finally {
    if (keep) console.log(`Kept ${app}`);
    else fs.rmSync(app, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

try {
  main();
} catch (error) {
  console.error(`\nFAIL: ${error.message}`);
  process.exitCode = 1;
}
