import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { run } from "../src/cli.js";
import { capture, tempDir } from "../test-support/helpers.js";
import { PACKAGE_VERSION } from "../src/constants.js";
import { ADDED_TOKEN_IDS, renderTokensCss } from "../src/tokens-css.js";

const repo = path.resolve(import.meta.dirname, "..");

test("init writes tokens.css once, config, and Cargo assets", async () => {
  const cwd = tempDir();
  fs.writeFileSync(path.join(cwd, "Cargo.toml"), "[package]\nname = \"demo\"\nedition = \"2021\"\n");
  const io = capture();
  const code = await run(["init", "--no-install", "--cwd", cwd], io);
  assert.equal(code, 0, io.error());
  assert.match(io.text(), /link rel="stylesheet" href="\/tokens\.css"/);
  assert.equal(fs.existsSync(path.join(cwd, "tesso.config.json")), true);
  const cssPath = path.join(cwd, "public/tokens.css");
  assert.equal(fs.readFileSync(cssPath, "utf8"), renderTokensCss());
  const cargo = fs.readFileSync(path.join(cwd, "Cargo.toml"), "utf8");
  assert.match(cargo, /assets = \{ "\/" = "public" \}/);
  // Fusor refuses a package.json without a package-lock.json, so init must not leave one.
  assert.equal(fs.existsSync(path.join(cwd, "package.json")), false);

  const edited = fs
    .readFileSync(cssPath, "utf8")
    .replace("--background: oklch(99.2% 0.002 262)", "--background: oklch(98% 0 0)");
  fs.writeFileSync(cssPath, edited);
  const again = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], again), 0);
  assert.match(again.text(), /kept existing/);
  assert.match(again.text(), /--force/);
  assert.equal(fs.readFileSync(cssPath, "utf8"), edited);

  const forced = capture();
  assert.equal(await run(["init", "--force", "--no-install", "--cwd", cwd], forced), 0, forced.error());
  assert.match(forced.text(), /replaced public\/tokens.css/);
  assert.equal(fs.readFileSync(cssPath, "utf8"), renderTokensCss());
});

test("check accepts the starter and rejects a broken tokens file", async () => {
  const cwd = tempDir();
  const initIo = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], initIo), 0, initIo.error());
  const cssPath = path.join(cwd, "public/tokens.css");
  const css = fs.readFileSync(cssPath, "utf8");
  const dark = css.split("\n.dark {")[1];
  assert.match(dark, /--elevation:/);

  const checkIo = capture();
  assert.equal(await run(["check", "--cwd", cwd], checkIo), 0, checkIo.error());
  assert.match(checkIo.text(), /WCAG AA 4\.5:1/);
  assert.match(checkIo.text(), /has 52 tokens;/);
  assert.equal(fs.readFileSync(cssPath, "utf8"), css);

  const missing = css.replace("  --ring: var(--primary);\n", "");
  fs.writeFileSync(cssPath, missing);
  const missingIo = capture();
  assert.equal(await run(["check", "--cwd", cwd], missingIo), 1);
  assert.match(missingIo.error(), /missing --ring on :root/);

  const bad = css.replace("--primary: oklch(24% 0.015 262);", "--primary: red;");
  fs.writeFileSync(cssPath, bad);
  const badIo = capture();
  assert.equal(await run(["check", "--cwd", cwd], badIo), 1);
  assert.match(badIo.error(), /--primary on :root is "red"/);
  assert.match(badIo.error(), /oklch\(\)/);

  const low = css.replace("--foreground: oklch(22% 0.015 262);", "--foreground: oklch(98.5% 0 0);");
  fs.writeFileSync(cssPath, low);
  const lowIo = capture();
  assert.equal(await run(["check", "--cwd", cwd], lowIo), 1);
  assert.match(lowIo.error(), /--foreground on --background in :root is/);
  assert.match(lowIo.error(), /below WCAG AA 4\.5:1/);
});

test("check passes token files without valid status colors, with warnings", async () => {
  const check = async (css) => {
    const cwd = tempDir();
    fs.mkdirSync(path.join(cwd, "public"));
    fs.writeFileSync(path.join(cwd, "public/tokens.css"), css);
    fs.writeFileSync(path.join(cwd, "tesso.config.json"), JSON.stringify({ outFile: "public/tokens.css", prefix: "" }));
    const io = capture();
    assert.equal(await run(["check", "--cwd", cwd], io), 0, io.error());
    return { text: io.text(), warnings: io.text().split("\n").filter((line) => line.startsWith("warning: ")) };
  };
  const starter = renderTokensCss();
  const [light, dark] = starter.split("\n.dark {");
  const without = (css) => css.replace(/^  --(?:success|warning|info): .*\n/gm, "");

  const old = await check(without(starter));
  assert.match(old.text, /has 49 tokens;/);
  assert.equal(old.warnings.length, 3);
  for (const [i, name] of ["success", "warning", "info"].entries()) {
    assert.ok(old.warnings[i].includes(`missing --${name} on :root and .dark.`), old.warnings[i]);
  }

  // Light values that .dark inherits are missing there, and nothing else.
  const lightOnly = await check(`${light}\n.dark {${without(dark)}`);
  assert.equal(lightOnly.warnings.length, 3);
  for (const line of lightOnly.warnings) assert.match(line, /is missing --\w+ on \.dark\./);

  for (const [value, expected] of [
    ["#16a34a", /--success on :root is "#16a34a", which must be oklch\(\)/],
    ["oklch(50.8% 0.118 165.612 / 0.5)", /--success on :root must be an opaque/],
    ["oklch(90% 0.1 165)", /--success on --card in :root is .* below WCAG AA/],
    ["var(--brand)", /--success on :root is "var\(--brand\)", which does not resolve/],
    ["var(--success)", /--success on :root is "var\(--success\)", which does not resolve/],
  ]) {
    const { warnings } = await check(starter.replace(/--success: [^;]+/, () => `--success: ${value}`));
    assert.equal(warnings.length, 1, warnings.join("\n"));
    assert.match(warnings[0], expected);
  }
});

test("check passes a 0.9 token file, and names the newer tokens once", async () => {
  const cwd = tempDir();
  fs.mkdirSync(path.join(cwd, "public"));
  const added = ADDED_TOKEN_IDS.map((id) => `--${id}`);
  const old = renderTokensCss()
    .split("\n")
    .filter((line) => !added.some((name) => line.startsWith(`  ${name}:`)))
    .join("\n");
  fs.writeFileSync(path.join(cwd, "public/tokens.css"), old);
  fs.writeFileSync(path.join(cwd, "tesso.config.json"), JSON.stringify({ outFile: "public/tokens.css", prefix: "" }));
  const io = capture();
  assert.equal(await run(["check", "--cwd", cwd], io), 0, io.error());
  const warnings = io.text().split("\n").filter((line) => line.startsWith("warning: "));
  assert.equal(warnings.length, 1, warnings.join("\n"));
  for (const name of added) assert.ok(warnings[0].includes(name), name);
});

test("unknown config keys are rejected", async () => {
  const cwd = tempDir();
  fs.writeFileSync(
    path.join(cwd, "tesso.config.json"),
    JSON.stringify({
      outFile: "public/tokens.css",
      engine: "style-dictionary",
      prefix: "",
    }),
  );
  const io = capture();
  assert.equal(await run(["check", "--cwd", cwd], io), 1);
  assert.match(io.error(), /Unknown config key "engine"/);
});

test("committed example css matches the starter and passes check", async () => {
  const cwd = path.join(repo, "examples/counter-themed");
  const cssPath = path.join(cwd, "public/tokens.css");
  assert.equal(fs.readFileSync(cssPath, "utf8"), renderTokensCss());
  const check = capture();
  assert.equal(await run(["check", "--cwd", cwd], check), 0, check.error());
});

test("a non-empty prefix is rejected", async () => {
  const cwd = tempDir();
  fs.writeFileSync(
    path.join(cwd, "tesso.config.json"),
    `${JSON.stringify({ outFile: "public/tokens.css", prefix: "brand" }, null, 2)}\n`,
  );
  const io = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], io), 1);
  assert.match(io.error(), /prefix/);
});

test("init writes the Tailwind bridge when Fusor sets tailwind", async () => {
  const cwd = tempDir();
  fs.mkdirSync(path.join(cwd, "web"), { recursive: true });
  fs.writeFileSync(
    path.join(cwd, "Cargo.toml"),
    '[package]\nname = "demo"\nedition = "2021"\n\n[package.metadata.fusor]\nentry = "web/index.html"\ntailwind = "web/app.css"\n',
  );
  fs.writeFileSync(path.join(cwd, "web/app.css"), '@import "tailwindcss";\n\nbody { margin: 0; }\n');
  const io = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], io), 0, io.error());
  const css = fs.readFileSync(path.join(cwd, "web/app.css"), "utf8");
  assert.match(css, /@import "tailwindcss";/);
  assert.match(css, /\/\* tesso:theme \*\//);
  assert.match(css, /@theme inline \{/);
  assert.match(css, /--color-primary: var\(--primary\);/);
  assert.match(css, /--color-background: var\(--background\);/);
  assert.match(css, /--spacing-1: var\(--space-1\);/);
  assert.match(css, /--text-sm: var\(--type-sm\);/);
  assert.match(css, /--radius-sm: var\(--corner-tight\);/);
  assert.match(css, /--radius-md: var\(--corner-tight\);/);
  assert.match(css, /--radius-lg: var\(--radius\);/);
  assert.match(css, /--radius-xl: calc\(var\(--radius\) \+ 4px\);/);
  assert.match(css, /--shadow-sm: var\(--elevation\);/);
  assert.match(css, /--shadow-md: var\(--elevation-lg\);/);
  assert.match(css, /body \{ margin: 0; \}/);
  assert.equal(css.match(/@theme inline/g).length, 1);
  const again = capture();
  assert.equal(await run(["init", "--no-install", "--cwd", cwd], again), 0, again.error());
  assert.equal(fs.readFileSync(path.join(cwd, "web/app.css"), "utf8"), css);
  assert.match(again.text(), /kept the tesso @theme inline block/);

  const plain = tempDir();
  fs.writeFileSync(path.join(plain, "Cargo.toml"), '[package]\nname = "demo"\nedition = "2021"\n');
  assert.equal(await run(["init", "--no-install", "--cwd", plain], capture()), 0);
  assert.equal(fs.existsSync(path.join(plain, "web/app.css")), false);
});

test("the CLI version matches package.json", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repo, "package.json"), "utf8"));
  assert.equal(PACKAGE_VERSION, pkg.version);
});

test("list prints components and screens apart", async () => {
  const io = capture();
  assert.equal(await run(["list", "--registry", path.join(repo, "registry"), "--cwd", tempDir()], io), 0, io.error());
  const [components, screens] = io.text().split("Screens from ");
  assert.match(components, /^Components from /);
  assert.match(components, /^ {2}button +Button: /m);
  assert.doesNotMatch(components, /^ {2}sign-in /m);
  assert.match(screens, /^ {2}sign-in +Sign In: .+\(needs alert, button/m);
});
