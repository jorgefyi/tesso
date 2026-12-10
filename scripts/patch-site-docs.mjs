import fs from "node:fs";

const file = "site/web/index.html";
let html = fs.readFileSync(file, "utf8");
const nl = html.includes("\r\n") ? "\r\n" : "\n";

const pages = [
  ["theme-toggle", "Theme Toggle"],
  ["input", "Input"],
  ["label", "Label"],
  ["textarea", "Textarea"],
  ["checkbox", "Checkbox"],
  ["switch", "Switch"],
  ["badge", "Badge"],
  ["alert", "Alert"],
  ["separator", "Separator"],
  ["spinner", "Spinner"],
];

function methodName(page, prefix) {
  if (page === "theme-toggle") return `${prefix}_theme_toggle`;
  return `${prefix}_${page.replace(/-/g, "_")}`;
}

if (!html.includes('"/docs/theme-toggle": "theme-toggle"')) {
  html = html.replace(
    `"/docs/dialog": "dialog",${nl}        };`,
    `"/docs/dialog": "dialog",${nl}${pages
      .map(([p]) => `          "/docs/${p}": "${p}",`)
      .join(nl)}${nl}        };`,
  );

  html = html.replace(
    `"/docs/dialog": "Dialog — Tesso",${nl}        };`,
    `"/docs/dialog": "Dialog — Tesso",${nl}${pages
      .map(([p, t]) => `          "/docs/${p}": "${t} — Tesso",`)
      .join(nl)}${nl}        };`,
  );
}

const nav = pages
  .map(([p, t]) => {
    const method = methodName(p, "nav");
    return `                <a class="docs-nav-link" href="/docs/${p}" aria-current="{{ state.${method}() }}">${t}</a>`;
  })
  .join(nl);

if (!html.includes('href="/docs/theme-toggle"')) {
  html = html.replace(
    `<a class="docs-nav-link" href="/docs/dialog" aria-current="{{ state.nav_dialog() }}">Dialog</a>${nl}              </nav>`,
    `<a class="docs-nav-link" href="/docs/dialog" aria-current="{{ state.nav_dialog() }}">Dialog</a>${nl}${nav}${nl}              </nav>`,
  );
}

const snippetButton = [
  `              <button type="button" class="snippet-copy tesso-button tesso-button-quiet tesso-button-sm" aria-label="Copy code" data-snippet-copy>`,
  `                <span class="copy-icon copy-icon-copy" aria-hidden="true" data-copy-idle></span>`,
  `                <span class="copy-icon copy-icon-check" aria-hidden="true" hidden data-copy-done></span>`,
  `              </button>`,
].join(nl);

function section(page, title, body) {
  const hide = methodName(page, "hide");
  const snippet = methodName(page, "") ? `${page.replace(/-/g, "_")}_snippet` : "";
  const snippetFn =
    page === "theme-toggle" ? "theme_toggle_snippet" : `${page}_snippet`;
  return [
    `          <section data-page="${page}" hidden="{{ state.${hide}() }}">`,
    `            <h1>${title}</h1>`,
    body,
    `            <div class="code-wrap">`,
    `              <pre>{{ state.${snippetFn}() }}</pre>`,
    snippetButton,
    `            </div>`,
    `          </section>`,
  ].join(nl);
}

const sections = [
  section(
    "theme-toggle",
    "Theme Toggle",
    [
      `            <p>Icon button that toggles <code>.dark</code> on <code>&lt;html&gt;</code> and writes <code>theme</code> to <code>localStorage</code>. Shows the moon in light mode and the sun in dark mode. <code>size</code> is <code>sm</code>, <code>md</code> (default), or <code>lg</code> — same scale as Button. Adding it also adds button.</p>`,
      `            <p>Put the FOUC theme script in <code>web/index.html</code> so the first paint matches the stored or OS preference.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row">`,
      `              <ThemeToggle></ThemeToggle>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "input",
    "Input",
    [
      `            <p>Controlled single-line field. The page owns a <code>Signal&lt;String&gt;</code> as <code>value</code>. <code>type_name</code> maps to native <code>type</code>. Pair with Label via matching <code>id</code> / <code>for_id</code>.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row field-stack">`,
      `              <Label for_id="demo-email">Email</Label>`,
      `              <Input id="demo-email" type_name="email" placeholder="you@example.com" value="{{ state.email.clone() }}"></Input>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "label",
    "Label",
    [
      `            <p><code>for_id</code> maps to native <code>for</code>. Set <code>required</code> to show a required marker.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row">`,
      `              <Label for_id="demo-label" required="{{ true }}">Email</Label>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "textarea",
    "Textarea",
    [
      `            <p>Controlled multi-line field. The page owns a <code>Signal&lt;String&gt;</code> as <code>value</code>. Auto-resize is out of scope.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row field-stack">`,
      `              <Label for_id="demo-bio">Bio</Label>`,
      `              <Textarea id="demo-bio" placeholder="A short bio" value="{{ state.bio.clone() }}"></Textarea>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "checkbox",
    "Checkbox",
    [
      `            <p>Native checkbox with a label slot. The page owns a <code>Signal&lt;bool&gt;</code> as <code>checked</code>.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row">`,
      `              <Checkbox checked="{{ state.tos.clone() }}">Accept the terms</Checkbox>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "switch",
    "Switch",
    [
      `            <p>On/off control with <code>role="switch"</code>. Prefer Switch for immediate settings; use Checkbox for form submit values.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row">`,
      `              <Switch checked="{{ state.alerts.clone() }}">Email alerts</Switch>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "badge",
    "Badge",
    [
      `            <p><code>variant</code> is <code>default</code>, <code>secondary</code>, <code>outline</code>, or <code>danger</code>. Not interactive.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="row example-row">`,
      `              <Badge variant="default">New</Badge>`,
      `              <Badge variant="secondary">Beta</Badge>`,
      `              <Badge variant="outline">Draft</Badge>`,
      `              <Badge variant="danger">Failed</Badge>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "alert",
    "Alert",
    [
      `            <p>Inline status banner. Danger uses <code>role="alert"</code>; the others use <code>role="status"</code>. Not a toast.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row field-stack">`,
      `              <Alert variant="info" title="Note">Token check reads public/tokens.css.</Alert>`,
      `              <Alert variant="warning" title="Heads up">A foreground/background pair failed WCAG AA.</Alert>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "separator",
    "Separator",
    [
      `            <p><code>orientation</code> is <code>horizontal</code> (the default) or <code>vertical</code>.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="example-row field-stack">`,
      `              <p class="meta">Above</p>`,
      `              <Separator></Separator>`,
      `              <p class="meta">Below</p>`,
      `              <div class="row">`,
      `                <span>Left</span>`,
      `                <Separator orientation="vertical"></Separator>`,
      `                <span>Right</span>`,
      `              </div>`,
      `            </div>`,
    ].join(nl),
  ),
  section(
    "spinner",
    "Spinner",
    [
      `            <p>CSS-only loading indicator. Animation pauses when <code>prefers-reduced-motion: reduce</code>.</p>`,
      `            <p class="example-label">Example</p>`,
      `            <div class="row example-row">`,
      `              <Spinner size="sm" label="Loading"></Spinner>`,
      `              <Spinner size="md" label="Loading"></Spinner>`,
      `              <Spinner size="lg" label="Loading"></Spinner>`,
      `            </div>`,
    ].join(nl),
  ),
].join(`${nl}${nl}`);

if (!html.includes('data-page="theme-toggle"')) {
  const marker = [
    `          </section>`,
    ``,
    `              </div>`,
    `            </div>`,
    `          </div>`,
    ``,
    `          <section data-page="test"`,
  ].join(nl);

  const replacement = [
    `          </section>`,
    sections,
    `              </div>`,
    `            </div>`,
    `          </div>`,
    ``,
    `          <section data-page="test"`,
  ].join(nl);

  if (!html.includes(marker)) {
    throw new Error("Could not find dialog→test insertion marker in site/web/index.html");
  }
  html = html.replace(marker, replacement);
}

html = html.replace(
  "Button, Card, and Dialog are files in your app. Change them there.",
  "Components are files in your app. Change them there.",
);

fs.writeFileSync(file, html);
console.log("updated", file);
console.log("has theme-toggle section:", html.includes('data-page="theme-toggle"'));
console.log("has theme-toggle nav:", html.includes('href="/docs/theme-toggle"'));
console.log("has theme-toggle known:", html.includes('"/docs/theme-toggle": "theme-toggle"'));
