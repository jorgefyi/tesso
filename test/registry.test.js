import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { validateComponent } from "../src/registry.js";
import { ADDED_TOKEN_IDS, TOKEN_IDS } from "../src/tokens-css.js";

const repo = path.resolve(import.meta.dirname, "..");
const registry = path.join(repo, "registry");

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
}

const NAMES = fs
  .readdirSync(registry)
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.replace(/\.json$/, ""));

function fileContent(item, suffix) {
  return item.files.find((file) => file.target.endsWith(suffix)).content;
}

test("each component ships every file it names", () => {
  for (const name of NAMES) {
    const item = validateComponent(load(name));
    assert.equal(item.name, name);
    assert.equal(item.css.marker, name);
    assert.doesNotMatch(item.css.content, /rgba?\(/, name);
    const targets = item.files.map((file) => file.target);
    const templates = [];
    for (const file of item.files) {
      assert.doesNotMatch(file.content, /<svg/i, `${name} ${file.target}`);
      if (!file.target.endsWith(".rs")) continue;
      for (const [, html] of file.content.matchAll(/fusor::template!\("([^"]+)"\)/g)) templates.push(html);
    }
    assert.deepEqual(templates.sort(), targets.filter((target) => target.endsWith(".html")).sort(), name);
    assert.deepEqual(
      item.rustModules.map((rustModule) => `src/${rustModule.module}.rs`).sort(),
      targets.filter((target) => target.endsWith(".rs")).sort(),
      name,
    );
  }
});

test("select markup is a native select with invalid and focus states", () => {
  const item = load("select");
  const html = fileContent(item, "select.html");
  assert.match(html, /<select/);
  assert.match(html, /aria-invalid="\{\{ state\.attrs\.aria_invalid\(\) \}\}"/);
  assert.match(html, /disabled="\{\{ state\.disabled\.get\(\) \}\}"/);
  assert.match(item.css.content, /\.tesso-select-control:focus-visible \{\s*outline: 2px solid var\(--ring\);/);
});

test("radio group markup is native radios in a fieldset", () => {
  const item = load("radio-group");
  const group = fileContent(item, "radio_group.html");
  assert.match(group, /<fieldset/);
  assert.match(group, /<legend class="tesso-radio-group-legend">\s*\{\{ state\.legend \}\}/);
  const radio = fileContent(item, "radio.html");
  assert.match(radio, /type="radio"/);
  assert.match(radio, /name="\{\{ state\.name \}\}"/);
  assert.match(radio, /checked="\{\{ state\.is_checked\(\) \}\}"/);
});

test("every form control takes its id, error, and description from Field", () => {
  for (const name of ["input", "textarea", "select", "checkbox", "switch", "radio_group", "combobox"]) {
    const html = fileContent(load(name.replace("_", "-")), `${name}.html`);
    for (const [attribute, method] of [["id", "id"], ["aria-invalid", "aria_invalid"], ["aria-required", "aria_required"], ["aria-describedby", "described_by"]]) {
      assert.ok(html.includes(` ${attribute}="{{ state.attrs.${method}() }}"`), `${name} ${attribute}`);
    }
  }
  // A plain fieldset is a group, which cannot be invalid or required.
  assert.match(fileContent(load("radio-group"), "radio_group.html"), /role="radiogroup"/);
});

test("tabs markup has tablist, tab, and tabpanel roles", () => {
  const item = load("tabs");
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

test("toast markup is a mounted live region with a Dismiss button", () => {
  const item = load("toast");
  const html = fileContent(item, "toast.html");
  assert.match(html, /<div class="\{\{ state\.region_classes\(\) \}\}" role="\{\{ state\.role\(\) \}\}" aria-atomic="true">/);
  assert.match(html, /hidden="\{\{ state\.hidden\(\) \}\}"/);
  assert.match(html, /aria-label="Dismiss" on:click="state\.dismiss\(\)"/);
  const rust = fileContent(item, "toast.rs");
  assert.match(rust, /"Escape"/);
  assert.match(rust, /"tesso-toast-region"/);
});

test("toaster markup is a named live region, and only danger toasts have a role of their own", () => {
  const item = load("toast");
  const html = fileContent(item, "toaster.html");
  assert.match(html, /role="region" aria-label="Notifications" aria-live="polite"/);
  assert.match(html, /role="\{\{ state\.item_role\(item\.get\(\)\.variant\) \}\}"\s+aria-atomic="true"/);
  assert.match(html, /aria-label="Dismiss" on:click="state\.on_dismiss\(item\.get\(\)\.id, &event\)"/);
  const rust = fileContent(item, "toaster.rs");
  assert.match(rust, /\(variant == "danger"\)\.then_some\("alert"\)/);
  assert.match(rust, /"Escape"/);
});

test("combobox markup is an editable combobox that controls a listbox popover", () => {
  const item = load("combobox");
  const html = fileContent(item, "combobox.html");
  assert.match(html, /<input[^>]*\srole="combobox"/);
  assert.match(html, /aria-expanded="\{\{ state\.aria_expanded\(\) \}\}"/);
  assert.match(html, /aria-controls="\{\{ state\.listbox_id\(\) \}\}"/);
  assert.match(html, /aria-autocomplete="list"/);
  assert.match(html, /aria-activedescendant="\{\{ state\.active_descendant\(\) \}\}"/);
  assert.match(html, /popover="manual"/);
  assert.match(html, /id="\{\{ state\.listbox_id\(\) \}\}" role="listbox"/);
  // The live region cannot be in the popover, which is hidden until it opens.
  assert.match(html, /<\/p>\s*<\/div>\s*<div class="tesso-combobox-status" role="status">/);
  assert.match(html, /aria-label="Clear"\s+hidden="\{\{ !state\.can_clear\(\) \}\}"/);
  const option = fileContent(item, "combobox_option.html");
  assert.match(option, /role="option"/);
  assert.match(option, /aria-selected="\{\{ state\.aria_selected\(\) \}\}"/);
  // A display value would show a closed popover.
  assert.doesNotMatch(item.css.content, /\.tesso-combobox-popover\s*\{[^}]*display\s*:/);
  const rust = fileContent(item, "combobox.rs");
  for (const key of ["ArrowDown", "ArrowUp", "Enter", "Escape", "Tab"]) assert.match(rust, new RegExp(`"${key}"`));
});

test("progress, link, and skeleton stay native and respect reduced motion", () => {
  const progress = load("progress");
  assert.match(fileContent(progress, "progress.html"), /<progress[\s\S]*value="\{\{ state\.value_attr\(\) \}\}"/);
  assert.match(progress.css.content, /prefers-reduced-motion: no-preference[\s\S]*tesso-progress-slide/);
  const link = load("link");
  const anchor = fileContent(link, "link.html");
  assert.match(anchor, /<a\s/);
  assert.match(anchor, /\(opens in a new tab\)/);
  assert.match(link.css.content, /\.tesso-link:focus-visible \{/);
  const skeleton = load("skeleton");
  assert.match(fileContent(skeleton, "skeleton.html"), /aria-hidden="true"/);
  assert.match(skeleton.css.content, /prefers-reduced-motion: no-preference[\s\S]*tesso-skeleton-pulse/);
});

test("component css uses plain variables inside @layer components", () => {
  const reserved = /var\(--(?:tesso-|ft-|color-|font-|shadow-|radius-|spacing|text-|leading-)/;
  for (const name of NAMES) {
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

test("button shows an outline ring on keyboard focus", () => {
  const css = load("button").css.content;
  assert.match(css, /\.tesso-button:focus-visible \{\s*outline: 2px solid var\(--ring\);\s*outline-offset: 2px;\s*\}/);
  assert.doesNotMatch(css, /:focus[^{]*\{[^}]*box-shadow/, "the focus ring is an outline so variant shadows cannot hide it");
});

test("dialog markup is a named native modal", () => {
  const item = load("dialog");
  const html = item.files.find((file) => file.target.endsWith("dialog.html")).content;
  assert.match(html, /<dialog/);
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="\{\{ state\.labelled_by\(\) \}\}"/);
  assert.match(html, /aria-describedby="\{\{ state\.described_by\(\) \}\}"/);
  assert.match(html, /on:cancel="state\.on_cancel\(&event\)"/);
  // A display value would show the dialog while it is closed.
  assert.doesNotMatch(item.css.content, /\.tesso-dialog\s*\{[^}]*display\s*:/);
  const rust = item.files.find((file) => file.target.endsWith("dialog.rs")).content;
  assert.match(rust, /\.show_modal\(\)/);
  assert.match(rust, /dialog_a11y::choose_opener/);
  assert.match(rust, /\.background_inert\(\)/);
});

test("menu and tooltip are native popovers with the roles and names they need", () => {
  const menu = load("menu");
  const html = fileContent(menu, "menu.html");
  assert.match(html, /popovertarget="\{\{ state\.id\.as_str\(\) \}\}"\s+aria-haspopup="menu"\s+aria-expanded=/);
  assert.match(html, /popover="auto"\s+role="menu"\s+aria-labelledby=/);
  assert.match(fileContent(menu, "menu_item.html"), /role="menuitem"\s+tabindex="-1"/);
  const tooltip = load("tooltip");
  assert.match(fileContent(tooltip, "tooltip.html"), /popover="manual"\s+role="tooltip"/);
  // A display value would show a closed popover.
  for (const [item, name] of [[menu, "menu-list"], [tooltip, "tooltip-text"]]) {
    assert.doesNotMatch(item.css.content, new RegExp(`\\.tesso-${name}\\s*\\{[^}]*display\\s*:`));
  }
});

test("table is a named native table that the keyboard can scroll and sort", () => {
  const table = load("table");
  assert.match(fileContent(table, "table.html"), /role="region" tabindex="0" aria-label="\{\{ state\.label \}\}"[^<]*<table aria-label="\{\{ state\.label \}\}"/);
  const header = fileContent(table, "sort_header.html");
  assert.match(header, /<th[^>]*scope="col"[^>]*aria-sort="\{\{ state\.aria_sort\(\) \}\}"[^>]*>\s*<button type="button"/);
  assert.match(table.css.content, /\.tesso-table \{[^}]*overflow-x: auto/);
});

test("popover markup is a button and a named panel, not a menu", () => {
  const popover = load("popover");
  const html = fileContent(popover, "popover.html");
  assert.match(html, /aria-haspopup="dialog"\s+aria-expanded="\{\{ state\.aria_expanded\(\) \}\}"\s+aria-controls="\{\{ state\.id\.as_str\(\) \}\}"/);
  assert.match(html, /popover="auto"\s+role="dialog"\s+aria-labelledby="\{\{ state\.trigger_id\(\) \}\}"/);
  // A display value would show a closed popover.
  assert.doesNotMatch(popover.css.content, /\.tesso-popover-panel\s*\{[^}]*display\s*:/);
});

test("sheet is a Dialog with both of its slots, and slides only where motion is fine", () => {
  const sheet = load("sheet");
  assert.deepEqual(sheet.dependencies, ["dialog"]);
  const html = fileContent(sheet, "sheet.html");
  assert.match(html, /<Dialog\s/);
  assert.match(html, /<Children><\/Children>\s*<template slot="footer"><Children name="footer"><\/Children><\/template>/);
  assert.match(sheet.css.content, /prefers-reduced-motion: no-preference[\s\S]*animation: tesso-sheet-enter/);
});

test("app shell markup has a skip link, a named nav, main, and one native dialog", () => {
  const shell = load("app-shell");
  const html = fileContent(shell, "app_shell.html");
  assert.match(html, /^<template[^>]*>\s*<div[^>]*>\s*<a class="tesso-shell-skip" href="\{\{ state\.main_href\(\) \}\}"/);
  assert.match(html, /<nav class="tesso-nav" aria-label="\{\{ state\.label \}\}"><Children name="nav">/);
  assert.match(html, /<main [^>]*id="\{\{ state\.main_id\(\) \}\}" tabindex="-1"><Children><\/Children><\/main>/);
  assert.equal(html.match(/<dialog/g).length, 1);
  const link = fileContent(shell, "nav_link.html");
  assert.match(link, /data-fusor-link="\{\{ state\.router_attr\(\) \}\}"\s+aria-current="\{\{ state\.aria_current\(\) \}\}"/);
  assert.match(shell.css.content, /\[aria-current="page"\]::before \{[^}]*var\(--thread, 2px\) solid var\(--primary\)/);
  // Shown while closed only where it is part of the sidebar.
  assert.doesNotMatch(shell.css.content, /\.tesso-shell-menu\s*\{[^}]*display\s*:/);
});

test("the layout components give newer tokens a fallback", () => {
  for (const name of ["popover", "sheet", "app-shell"]) {
    for (const variable of load(name).cssVariables) assert.ok(!ADDED_TOKEN_IDS.includes(variable.slice(2)), `${name} ${variable}`);
  }
});
