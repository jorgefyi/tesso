import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { validateComponent } from "../src/registry.js";
import { TOKEN_IDS } from "../src/tokens-css.js";

const repo = path.resolve(import.meta.dirname, "..");
const registry = path.join(repo, "registry");

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
}

test("each component is one JSON file and the old source copies are gone", () => {
  assert.equal(fs.existsSync(path.join(registry, "components")), false);
  assert.equal(fs.existsSync(path.join(registry, "registry.json")), false);
  const names = fs
    .readdirSync(registry)
    .filter((name) => name.endsWith(".json"))
    .sort();
  assert.deepEqual(names, [
    "alert.json",
    "badge.json",
    "button.json",
    "card.json",
    "checkbox.json",
    "dialog.json",
    "input.json",
    "label.json",
    "link.json",
    "progress.json",
    "radio-group.json",
    "select.json",
    "separator.json",
    "skeleton.json",
    "spinner.json",
    "switch.json",
    "tabs.json",
    "textarea.json",
    "theme-toggle.json",
    "toast.json",
  ]);
  const dialog = validateComponent(load("dialog"));
  assert.deepEqual(dialog.dependencies, ["button"]);
  assert.equal(dialog.tessoUi, "0.5.0");
  assert.equal(dialog.fusor, "0.1.7");
  assert.equal(load("button").fusor, "0.1.7");
  assert.equal(load("card").fusor, "0.1.7");
  assert.deepEqual(load("theme-toggle").dependencies, ["button"]);
  assert.equal(load("theme-toggle").rustModules[0].module, "theme");
  assert.equal(load("theme-toggle").rustModules[0].use, undefined);
  const button = load("button").files.find((file) => file.target.endsWith("button.rs")).content;
  assert.match(button, /#\[input\(default = "primary"\)\]\s+variant: &'static str,/);
  assert.match(button, /#\[input\(default = "md"\)\]\s+size: &'static str,/);
  const dialogRust = load("dialog").files.find((file) => file.target.endsWith("dialog.rs")).content;
  assert.match(dialogRust, /#\[derive\(fusor::Inputs\)\]\s+pub struct DialogInputs/);
  const inputRust = load("input").files.find((file) => file.target.endsWith("input.rs")).content;
  assert.match(inputRust, /value: Signal<String>/);
  assert.match(inputRust, /type_name: &'static str/);
});

const WAVE2 = ["select", "radio-group", "tabs", "toast", "progress", "link", "skeleton"];

function fileContent(item, suffix) {
  return item.files.find((file) => file.target.endsWith(suffix)).content;
}

test("wave 2 components match their authoring sources and stay on the 0.5.0 / 0.1.7 floor", () => {
  for (const name of WAVE2) {
    const item = validateComponent(load(name));
    assert.equal(item.tessoUi, "0.5.0", name);
    assert.equal(item.fusor, "0.1.7", name);
    assert.deepEqual(item.dependencies, [], name);
    assert.equal(item.css.marker, name);
    const source = path.join(registry, "_wave2", name);
    const css = fs.readFileSync(path.join(source, fs.readdirSync(source).find((file) => file.endsWith(".css"))), "utf8");
    assert.equal(item.css.content, css.replace(/\r\n/g, "\n"), name);
    assert.doesNotMatch(item.css.content, /\r/, name);
    assert.match(item.css.content, /^@layer properties, theme, base, components, utilities;\n\n@layer components \{/, name);
    assert.doesNotMatch(item.css.content, /rgba?\(/, name);
    for (const file of item.files) {
      assert.doesNotMatch(file.content, /<svg/i, `${name} ${file.target}`);
      assert.doesNotMatch(file.content, /\r/, `${name} ${file.target}`);
      if (file.target.endsWith(".rs")) {
        const html = file.target.replace(/^src\//, "web/components/").replace(/\.rs$/, ".html");
        assert.ok(file.content.includes(`fusor::template!("${html}");`), `${name} ${file.target}`);
        assert.ok(item.files.some((other) => other.target === html), `${name} ships ${html}`);
      }
    }
    for (const rustModule of item.rustModules) {
      assert.ok(item.files.some((file) => file.target === `src/${rustModule.module}.rs`), `${name} ${rustModule.module}`);
    }
  }
});

test("select binds a Signal<String> to a native select whose options are children", () => {
  const item = load("select");
  const html = fileContent(item, "select.html");
  assert.match(html, /<select[\s\S]*bind="state\.value"[\s\S]*<Children><\/Children>\s*<\/select>/);
  assert.match(html, /aria-invalid="\{\{ state\.aria_invalid\(\) \}\}"/);
  assert.match(html, /disabled="\{\{ state\.disabled \}\}"/);
  for (const size of ["sm", "md", "lg"]) assert.match(html, new RegExp(`tesso-select-${size}`));
  const rust = fileContent(item, "select.rs");
  assert.match(rust, /value: Signal<String>/);
  assert.match(rust, /#\[input\(default = "md"\)\]\s+size: &'static str,/);
  assert.match(item.css.content, /\.tesso-select-control:focus \{\s*outline: 2px solid var\(--ring\);/);
  assert.match(item.css.content, /\.tesso-select-invalid \.tesso-select-control \{\s*border-color: var\(--destructive\);/);
});

test("radio group shares one signal across native radios in a fieldset", () => {
  const item = load("radio-group");
  assert.deepEqual(
    item.rustModules.map((rustModule) => rustModule.use),
    ["use crate::radio_group::RadioGroup;", "use crate::radio::Radio;"],
  );
  const group = fileContent(item, "radio_group.html");
  assert.match(group, /<fieldset/);
  assert.match(group, /<legend class="tesso-radio-group-legend">\{\{ state\.legend \}\}<\/legend>/);
  const radio = fileContent(item, "radio.html");
  assert.match(radio, /type="radio"/);
  assert.match(radio, /name="\{\{ state\.name \}\}"/);
  assert.match(radio, /checked="\{\{ state\.is_checked\(\) \}\}"/);
  assert.match(fileContent(item, "radio.rs"), /selected: Signal<String>/);
});

test("tabs wire tablist, tab, and tabpanel roles to a selected signal", () => {
  const item = load("tabs");
  assert.deepEqual(
    item.rustModules.map((rustModule) => rustModule.module),
    ["tab_list", "tab", "tab_panel"],
  );
  const list = fileContent(item, "tab_list.html");
  assert.match(list, /role="tablist"/);
  assert.match(list, /on:keydown="state\.on_keydown\(&event\)"/);
  const tab = fileContent(item, "tab.html");
  assert.match(tab, /role="tab"/);
  assert.match(tab, /aria-selected="\{\{ state\.aria_selected\(\) \}\}"/);
  assert.match(tab, /aria-controls="\{\{ state\.panel_id\(\) \}\}"/);
  assert.match(tab, /tabindex="\{\{ state\.tab_index\(\) \}\}"/);
  const panel = fileContent(item, "tab_panel.html");
  assert.match(panel, /role="tabpanel"/);
  assert.match(panel, /aria-labelledby="\{\{ state\.tab_id\(\) \}\}"/);
  assert.match(panel, /hidden="\{\{ state\.hidden\(\) \}\}"/);
  const keys = fileContent(item, "tab_list.rs");
  for (const key of ["ArrowRight", "ArrowLeft", "Home", "End"]) assert.match(keys, new RegExp(`"${key}"`));
  for (const feature of ["KeyboardEvent", "NodeList", "HtmlElement"]) {
    assert.ok(item.cargo.webSysFeatures.includes(feature), feature);
  }
});

test("toast keeps a mounted live region and closes through the open signal", () => {
  const item = load("toast");
  const html = fileContent(item, "toast.html");
  assert.match(html, /<div class="tesso-toast-region" role="\{\{ state\.role\(\) \}\}" aria-atomic="true">/);
  assert.match(html, /hidden="\{\{ state\.hidden\(\) \}\}"/);
  assert.match(html, /aria-label="Dismiss" on:click="state\.dismiss\(\)"/);
  const rust = fileContent(item, "toast.rs");
  assert.match(rust, /pub open: Signal<bool>/);
  assert.match(rust, /#\[input\(default = 5000\)\]\s+pub duration_ms: i32/);
  assert.match(rust, /fusor::effect_with_cleanup/);
  assert.match(rust, /"Escape"/);
  assert.match(item.css.content, /\.tesso-toast-region \{[^}]*position: fixed;/);
});

test("progress, link, and skeleton stay native and respect reduced motion", () => {
  const progress = load("progress");
  assert.match(fileContent(progress, "progress.html"), /<progress[\s\S]*value="\{\{ state\.value_attr\(\) \}\}"/);
  assert.match(fileContent(progress, "progress.rs"), /value: Signal<f64>/);
  assert.match(progress.css.content, /prefers-reduced-motion: no-preference[\s\S]*tesso-progress-slide/);
  const link = load("link");
  const anchor = fileContent(link, "link.html");
  assert.match(anchor, /<a\s/);
  assert.match(anchor, /\(opens in a new tab\)/);
  assert.match(link.css.content, /\.tesso-link:focus:not\(:focus-visible\)/);
  const skeleton = load("skeleton");
  assert.match(fileContent(skeleton, "skeleton.html"), /aria-hidden="true"/);
  assert.match(skeleton.css.content, /prefers-reduced-motion: no-preference[\s\S]*tesso-skeleton-pulse/);
});

test("site tesso.css carries every wave 2 block from the registry", () => {
  const built = fs.readFileSync(path.join(repo, "site", "public", "tesso.css"), "utf8").replace(/\r\n/g, "\n");
  for (const name of WAVE2) {
    const expected = `/* tesso:${name} */\n${load(name).css.content.trim()}\n/* /tesso:${name} */`;
    assert.ok(built.includes(expected), name);
  }
});

test("component css uses plain variables inside @layer components", () => {
  const reserved = /var\(--(?:tesso-|ft-|color-|font-|shadow-|radius-|spacing|text-|leading-)/;
  const names = fs
    .readdirSync(registry)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.replace(/\.json$/, ""));
  for (const name of names) {
    const item = validateComponent(load(name));
    const css = item.css.content;
    assert.match(css, /@layer components/);
    assert.doesNotMatch(css, /--ft-/);
    assert.doesNotMatch(css, reserved, name);
    const variables = css.match(/var\(--[^)]+\)/g) ?? [];
    assert.ok(variables.length > 0, name);
    for (const variable of item.cssVariables) {
      assert.equal(TOKEN_IDS.includes(variable.slice(2)), true, `${name} ${variable}`);
    }
  }
});

test("button focus keeps a ring for keyboard and clears it only for pointer", () => {
  const css = load("button").css.content;
  assert.match(css, /\.tesso-button:focus \{\s*outline: 2px solid var\(--ring\);\s*outline-offset: 2px;\s*\}/);
  assert.match(css, /\.tesso-button:focus:not\(:focus-visible\) \{\s*outline: none;\s*\}/);
  assert.doesNotMatch(css, /\.tesso-button:focus \{\s*outline: none;/);
  assert.doesNotMatch(css, /:focus[^{]*\{[^}]*box-shadow/, "the focus ring is an outline so variant shadows cannot hide it");
  const built = fs.readFileSync(path.join(repo, "site", "public", "tesso.css"), "utf8");
  assert.match(built, /\.tesso-button:focus:not\(:focus-visible\)/);
  assert.doesNotMatch(built, /\.tesso-button:focus \{\s*outline: none;/);
});

test("dialog markup is a native modal wired to the tested decisions", () => {
  const item = load("dialog");
  const html = item.files.find((file) => file.target.endsWith("dialog.html")).content;
  assert.match(html, /<dialog/);
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="\{\{ state\.labelled_by\(\) \}\}"/);
  assert.match(html, /aria-describedby="\{\{ state\.described_by\(\) \}\}"/);
  assert.match(html, /<Children name="footer"><\/Children>/);
  assert.match(html, /on:click="state\.on_backdrop_click\(&event\)"/);
  assert.match(html, /on:cancel="state\.on_cancel\(&event\)"/);
  assert.match(html, /on:close="state\.on_native_close\(\)"/);
  assert.match(item.css.content, /\.tesso-dialog::backdrop/);
  assert.match(item.css.content, /var\(--foreground\)/);
  assert.doesNotMatch(item.css.content, /\.tesso-dialog\s*\{[^}]*display\s*:/);
  const rust = item.files.find((file) => file.target.endsWith("dialog.rs")).content;
  assert.match(rust, /\.show_modal\(\)/);
  assert.match(rust, /dialog_a11y::choose_opener/);
  assert.match(rust, /dialog_a11y::should_restore_focus/);
  assert.match(rust, /dialog_a11y::allows_escape/);
  assert.match(rust, /\.background_inert\(\)/);
  assert.match(rust, /\.escape\(\)/);
  assert.doesNotMatch(rust, /reopen_dialog|EscapeGate/);
  assert.doesNotMatch(rust, /keydown/);
  assert.doesNotMatch(html, /<svg/i);
});
