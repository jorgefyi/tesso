import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ADDED_TOKEN_IDS } from "../src/tokens-css.js";

const registry = path.resolve(import.meta.dirname, "../registry");
const load = (name) => JSON.parse(fs.readFileSync(path.join(registry, `${name}.json`), "utf8"));
const content = (item, suffix) => item.files.find((file) => file.target.endsWith(suffix)).content;

test("new components read newer tokens with a fallback", () => {
  for (const name of ["icon", "avatar", "empty-state", "pagination", "accordion"]) {
    const { cssVariables, css } = load(name);
    assert.deepEqual(cssVariables.filter((id) => ADDED_TOKEN_IDS.includes(id.slice(2))), [], name);
    assert.doesNotMatch(css.content, /gradient|box-shadow/, name);
  }
});

test("icon is a mask in the text color, hidden unless it has a label", () => {
  const { css, ...icon } = load("icon");
  const html = content(icon, "icon.html");
  assert.match(html, /role="\{\{ state\.role\(\) \}\}"\s+aria-label="\{\{ state\.aria_label\(\) \}\}"\s+aria-hidden="\{\{ state\.aria_hidden\(\) \}\}"/);
  assert.match(css.content, /\.tesso-icon \{[^}]*background-color: currentColor;[^}]*\n\s+mask: var\(--icon\)/);
  assert.match(css.content, /forced-colors: active/);
  assert.match(css.content, /ISC License[\s\S]*Lucide Icons and Contributors[\s\S]*Cole Bemis/);
});

test("the icon docs list and show every icon that ships", () => {
  const site = path.join(registry, "../site");
  const shipped = [...load("icon").css.content.matchAll(/\.tesso-icon-([\w-]+) \{\s*--icon: url\("data:image\/svg\+xml,/g)].map((match) => match[1]);
  assert.equal(shipped.length, 50);
  const list = /## Icons\n\n(.+)\n/.exec(fs.readFileSync(path.join(site, "public/docs/icon.md"), "utf8").replace(/\r\n/g, "\n"))[1];
  assert.deepEqual([...list.matchAll(/`([\w-]+)`/g)].map((match) => match[1]), shipped);
  const demo = fs.readFileSync(path.join(site, "docs-demos/icon.html"), "utf8");
  for (const name of shipped) assert.ok(demo.includes(`<Icon name="${name}" size="lg">`), name);
});

test("avatar is a named image with initials behind the picture", () => {
  const html = content(load("avatar"), "avatar.html");
  assert.match(html, /role="\{\{ state\.role\(\) \}\}"\s+aria-label="\{\{ state\.aria_label\(\) \}\}"/);
  assert.match(html, /<img[^>]*alt=""[^>]*on:error="state\.settle\(false\)"/);
});

test("empty state has a heading and slots for an icon and actions", () => {
  const html = content(load("empty-state"), "empty_state.html");
  assert.match(html, /<h2 [^>]*aria-level="\{\{ state\.aria_level\(\) \}\}"/);
  for (const slot of ["icon", "actions"]) assert.ok(html.includes(`<Children name="${slot}">`), slot);
});

test("pagination is a named nav that marks the current page", () => {
  const item = load("pagination");
  const html = content(item, "pagination.html");
  assert.match(html, /<nav [^>]*aria-label="\{\{ state\.label \}\}"/);
  assert.match(html, /aria-current="\{\{ state\.aria_current\(slot\.get\(\)\) \}\}"/);
  // A disabled button would drop keyboard focus.
  assert.doesNotMatch(html, /\sdisabled=/);
  assert.match(item.css.content, /\[aria-current="page"\]::after \{[^}]*height: var\(--thread, 2px\);\s*background: var\(--primary\)/);
});

test("accordion is native details with one name for the group", () => {
  const item = load("accordion");
  assert.match(content(item, "accordion_item.html"), /<details[^>]*name="\{\{ state\.group\(\) \}\}"\s+open="\{\{ state\.open\.get\(\) \}\}"[^>]*>\s*<summary/);
  assert.match(item.css.content, /prefers-reduced-motion: no-preference[\s\S]*transition: rotate/);
});
