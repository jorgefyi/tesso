# Tesso

[![npm](https://img.shields.io/npm/v/tesso-ui)](https://www.npmjs.com/package/tesso-ui)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Tesso is a CLI that copies accessible components and plain CSS design tokens into your [Fusor](https://github.com/fusor-rs/fusor) project, so you own and edit the code. Those tokens are a CSS file, `public/tokens.css`. The npm package is `tesso-ui`. The binary is `tesso`.

The token file uses 41 plain CSS variables, with no `--tesso-` prefix: 18 semantic colors, `--radius`, and a structural ladder for space, type, corners, elevation, and motion. Color values are raw `oklch()` on `:root` and `.dark`. The same file works with or without Tailwind. When the Fusor app sets `tailwind`, `tesso init` writes an `@theme inline` bridge so utilities such as `bg-primary` follow `.dark`.

Tesso requires [Fusor](https://github.com/fusor-rs/fusor) 0.1.7 or newer. That release has default values for `#[input]`. 0.1.6 has the assets map, the `tailwind` key, named children, and optional attributes that Card and Dialog use.

## Quick start

```bash
npm install --save-dev tesso-ui
npx tesso-ui init
npx tesso-ui add button
fusor dev
```

Then add the stylesheets to `<head>`:

```html
<link rel="stylesheet" href="/tokens.css" />
<link rel="stylesheet" href="/tesso.css" />
```

`npx tesso-ui` and `tesso` run the same binary.

## Install

Node 20 or newer is required. Rust apps stay Node-free until they opt in with `init`. Quick start installs `tesso-ui`.

## Use

From a Fusor app root:

```bash
npx tesso-ui init
```

`init` writes:

- `tesso.config.json`
- `public/tokens.css`, once, with the 41 starter tokens (colors, radius, and the structural ladder). If that file already exists, `init` leaves it alone. `--force` replaces it with the starter values
- an npm devDependency on `tesso-ui`
- `[package.metadata.fusor]` key `assets = { "/" = "public" }` when `assets` is missing. An existing `assets = "public"` string is left as it is; Fusor 0.1.7 wants the map
- an `@theme inline` block in the stylesheet named by `tailwind`, when that key is set

It does **not** call `fusor add`. Add the `/tokens.css` and `/tesso.css` stylesheets from Quick start to `<head>`.

To change a color, edit it in `public/tokens.css`, then check the file:

```bash
npx tesso-ui check
```

`check` reads that CSS file. Every required token must be present on `:root`, and every color on `.dark`. Color values must be `oklch()` or a `var()` that resolves to one. `--radius` must be a length or a `var()`. These foreground and background pairs must meet WCAG AA 4.5:1 in both themes:

| foreground | background |
| --- | --- |
| `--foreground` | `--background` |
| `--card-foreground` | `--card` |
| `--popover-foreground` | `--popover` |
| `--primary-foreground` | `--primary` |
| `--secondary-foreground` | `--secondary` |
| `--muted-foreground` | `--muted` |
| `--accent-foreground` | `--accent` |
| `--primary-foreground` | `--destructive` |

The last pair is the danger button, which has no `--destructive-foreground`. A failure names the token and the theme and exits non-zero. `check` does not write the file.

Commit `public/tokens.css`. Fusor copies `public/` as it is. There is no token build step.

## Components

```bash
npx tesso-ui list
npx tesso-ui add button card dialog
npx tesso-ui add input label checkbox switch
npx tesso-ui add select radio-group tabs toast
```

`add` copies each component's HTML and Rust into the app, appends its CSS to `public/tesso.css`, declares the module in `src/lib.rs`, and adds a `use` in `src/app.rs` when those files exist. It also links `/tesso.css` after `/tokens.css` when that link is missing. It prints the registry it used and what it wrote.

The default registry is `https://tesso.fyi/r/`. `tesso add button` reads `https://tesso.fyi/r/button.json`. `--registry` takes a base URL or a local folder, which is how CI and offline use read a checkout (`--registry ../registry`). `tesso.config.json` can set the same value as `registry`. The flag wins.

A file that is missing is written. A file that already matches is kept. A file that exists and differs is skipped, and `add` says so and still exits 0. `--diff` prints the diff and does not write. `--force` overwrites. `--overwrite` is the same as `--force`. A dependency is fetched first. An unknown name writes nothing.

If this CLI is older than the file's minimum `tesso-ui` version, `add` writes nothing and names the version it needs. If `Cargo.toml` depends on an older `fusor-core` than the file's minimum Fusor version, it refuses the same way. If the registry cannot be reached, `add` fails and names the URL.

`prefix` must be `""`. Components and the Tailwind bridge use plain names such as `--primary`. Component CSS is wrapped in `@layer components`, so a utility class on the same element overrides the component rule without `!important`. Each component's CSS first declares `@layer properties, theme, base, components, utilities`. `tesso.css` is linked before Tailwind, and that statement keeps preflight from landing in a later layer and wiping padding, fills, and sizes.

Card and Dialog use a named `footer` child (`<Children name="footer">`, filled with `<template slot="footer">`). Named children shipped in Fusor 0.1.6. Spacing, type, corners, elevation, and motion in the component CSS read the structural tokens in the starter set.

The parent module that owns the page template must import each component (`use crate::button::Button`). HTML files do not import each other. Component tags are PascalCase and need an explicit closing tag. They sit inside a native HTML element.

### Button

```html
<Button variant="primary" size="md" on_press="{{ state.save.clone() }}">Save</Button>
```

`variant` is `primary` (the default), `secondary`, `quiet`, or `danger`. `size` is `sm`, `md` (the default), or `lg`. Both are `&'static str` literals, and either can be omitted. `on_press` is `Rc<dyn Fn()>`. Fusor component tags cannot take `on:click` (that attribute is only for native elements), so the copied button calls `on:click` on its own `<button>` and the page passes the callback. Keyboard focus draws a ring from `--ring`. There's no `--destructive-foreground`; the danger button uses `--primary-foreground` for its text. That color is light on the light-theme destructive fill and dark on the lighter dark-theme fill.

### Card

```html
<Card title="Shift" description="A short line under the title.">
  <!-- body -->
  <template slot="footer">
    <p class="meta">Last reset just now</p>
  </template>
</Card>
```

`title` and `description` are `&'static str`. An empty string hides that line. The default `<Children>` slot is the body. `<template slot="footer">` fills the footer.

### Dialog

```html
<Dialog
  open="{{ state.dialog_open.clone() }}"
  title="Reset the counter?"
  description="This sets the count back to zero."
>
  <p>Body copy stays in the default slot.</p>
  <template slot="footer">
    <Button variant="quiet" size="md" on_press="{{ state.cancel.clone() }}">Cancel</Button>
  </template>
</Dialog>
```

`open` is a `Signal<bool>` the page owns. Closing the dialog, including Escape and a backdrop click, sets it back to false. `title` and `description` are static strings. An empty title or description hides that line and omits `aria-labelledby` or `aria-describedby`. Those attributes are `Option<&str>`, so Fusor 0.1.6 removes them when the value is `None`. The `hidden` flag is a `bool`.

The component renders a native `<dialog>` and calls `showModal()` while `open` is true, and `close()` when it becomes false. The browser then:

- traps focus inside the topmost dialog
- closes only that dialog on Escape when one dialog opens another, so the dialog underneath stays open
- makes the rest of the page inert
- paints the dialog in the top layer, so a parent with `transform` or `overflow` cannot clip it or bury it

The element sets `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby`. `::backdrop` is black at 50% in both themes. A click on the dialog outside the panel sets `open` to false, and so does the Close button.

Focus returns to the control that opened the dialog. Safari and Firefox do not focus a button on click, and the browser would put focus back on `<body>`, so Dialog records the `pointerdown` target and uses it when the focused element is `<body>` or `<html>`.

The browser gives each modal dialog its own close watcher when a user gesture opens it. A button inside one dialog opening the next is that gesture, so Escape closes only the top dialog. Two dialogs opened with no new gesture between them share a watcher group, and one Escape closes the group.

Fusor has no element ref. `dialog.rs` looks up `[data-tesso-dialog]` once when `open` becomes true. If that node is not mounted yet, it tries again on the next turn, not on a polling timer. Which dialog is on top, which element is the opener, and whether the page behind is inert live in `dialog_a11y.rs` and are covered by `cargo test`. `add dialog` adds the `web-sys` features this uses (`HtmlDialogElement`, `HtmlElement`, `Node`, and the listener types). fusor-core does not enable them.

### Theme Toggle

```html
<ThemeToggle></ThemeToggle>
```

Icon button that toggles `.dark` on `<html>` and persists `theme` in `localStorage`. Shows the moon in light mode and the sun in dark mode. `size` is `sm`, `md` (default), or `lg` — same scale as Button. Depends on Button styles. Put the FOUC theme script in `web/index.html` so the first paint matches.

### Input / Label / Textarea

```html
<Label for_id="email">Email</Label>
<Input id="email" type_name="email" value="{{ state.email.clone() }}"></Input>
<Textarea id="bio" value="{{ state.bio.clone() }}"></Textarea>
```

Controlled fields: the page owns a `Signal<String>` as `value`. `type_name` maps to native `type`. Pair Label’s `for_id` with the control’s `id`.

### Checkbox / Switch

```html
<Checkbox checked="{{ state.tos.clone() }}">Accept the terms</Checkbox>
<Switch checked="{{ state.alerts.clone() }}">Email alerts</Switch>
```

Controlled via `Signal<bool>`. Prefer Switch for immediate settings; Checkbox for form values. Indeterminate checkbox is out of scope.

### Badge / Alert / Separator / Spinner

```html
<Badge variant="default">New</Badge>
<Alert variant="warning" title="Heads up"><p>Body</p></Alert>
<Separator></Separator>
<Spinner size="md" label="Loading"></Spinner>
```

Presentational pieces on the starter token set. Alert danger uses `role="alert"`; other variants use `role="status"`. Alert is an inline banner, not a toast; use Toast for transient messages. Spinner is CSS-only and respects `prefers-reduced-motion`.

### Select

```html
<Label for_id="plan">Plan</Label>
<Select id="plan" value="{{ state.plan.clone() }}">
  <option value="free">Free</option>
  <option value="pro">Pro</option>
</Select>
```

Native single-choice select. The page owns a `Signal<String>` as `value`; `<option>` elements are children. The template uses Fusor's `bind` on the `<select>`, which applies the value after the options mount, so start the signal on one of the option values (or `""` with a placeholder `<option value="">`). `size`, `disabled`, and `invalid` match Input.

### Radio Group

```html
<RadioGroup legend="Shipping">
  <Radio name="shipping" value="standard" selected="{{ state.shipping.clone() }}">Standard</Radio>
  <Radio name="shipping" value="express" selected="{{ state.shipping.clone() }}">Express</Radio>
</RadioGroup>
```

`add radio-group` copies RadioGroup (a `<fieldset>` with a `<legend>`) and Radio (one native radio with a label slot). Every Radio shares one `name` and one `Signal<String>` as `selected`; the browser handles arrow keys between them. `orientation` is `vertical` or `horizontal`, and `disabled` on the group disables every radio.

### Tabs

```html
<TabList label="Account settings">
  <Tab group="settings" value="account" selected="{{ state.tab.clone() }}">Account</Tab>
  <Tab group="settings" value="password" selected="{{ state.tab.clone() }}">Password</Tab>
</TabList>
<TabPanel group="settings" value="account" selected="{{ state.tab.clone() }}"><p>Name and email.</p></TabPanel>
<TabPanel group="settings" value="password" selected="{{ state.tab.clone() }}"><p>Change your password.</p></TabPanel>
```

`add tabs` copies TabList, Tab, and TabPanel. They share a `group` id prefix and a `Signal<String>` as `selected`, which wires `aria-selected`, `aria-controls`, `aria-labelledby`, roving `tabindex`, and `hidden` panels. Arrow Left/Right, Home, and End move between enabled tabs and select them. Fusor has no element ref, so TabList finds its tabs from the key event's closest `[role="tablist"]`; `add tabs` adds the `KeyboardEvent`, `NodeList`, and `HtmlElement` `web-sys` features.

### Toast

```html
<Toast open="{{ state.saved.clone() }}" title="Saved" variant="success">
  <p>Your settings were updated.</p>
</Toast>
```

Transient message in a live region fixed to the bottom-right corner. `open` is a `Signal<bool>`; Dismiss, Escape, and the timer set it back to false. `duration_ms` defaults to 5000 (`0` keeps it open), and the timer pauses while the pointer or focus is on the toast. The region stays mounted so screen readers are listening before the message appears. `variant` is `info`, `success`, or `danger` (`role="alert"`).

### Progress / Link / Skeleton

```html
<Progress value="{{ state.upload.clone() }}" label="Upload"></Progress>
<Link href="/docs/button">Button docs</Link>
<Skeleton shape="circle"></Skeleton>
```

Progress is a native `<progress>` driven by a `Signal<f64>` (`max` defaults to 100; `indeterminate` drops the value). Link is a styled anchor with `default` and `muted` variants; `external` opens a new tab with `rel="noreferrer"` and a visually hidden note. Skeleton is an `aria-hidden` pulse placeholder in `text`, `rect`, or `circle` shapes, with optional `width` / `height`. Motion stops under `prefers-reduced-motion: reduce`.

## Fusor wiring

```toml
[package.metadata.fusor]
entry = "web/index.html"
assets = { "/" = "public" }
tailwind = "web/app.css"
output = "dist"
base-path = "/"
```

Fusor 0.1.7 wants `assets` as a map and accepts `tailwind`. `tesso init` writes the map when `assets` is missing, and leaves a string that is already there.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <script>
      (function () {
        try {
          var stored = localStorage.getItem("theme");
          var dark =
            stored === "dark" ||
            (stored !== "light" &&
              window.matchMedia("(prefers-color-scheme: dark)").matches);
          if (dark) document.documentElement.classList.add("dark");
        } catch (e) {}
      })();
    </script>
    <link rel="stylesheet" href="/tokens.css" />
    <link rel="stylesheet" href="/tesso.css" />
    <title>My Fusor App</title>
  </head>
  <body>
    <App state="{{ App::new() }}">
      <!-- your markup and components -->
    </App>
  </body>
</html>
```

`tokens.css` puts light values on `:root` and dark values on `.dark`. It does not contain `prefers-color-scheme`. Put `.dark` on `<html>` in the app. The snippet above applies a stored choice, or the OS setting, before first paint. An explicit `light` choice stays light even when the OS is dark. Fusor links the compiled Tailwind file itself. Use Fusor `class:name` for component state, not for the theme switch. See `examples/counter-themed` for the Cargo metadata, the HTML links, a FOUC script, and a Rust `ThemeToggle` component.

`--radius` and the structural ladder stay on `:root` (elevation also on `.dark`). Body copy uses `foreground` or `muted-foreground`. Component spacing, type, motion, and elevation read the structural tokens.

```css
body {
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font: 400 0.875rem/1.5 system-ui, sans-serif;
}
```

## Config

`tesso.config.json` matches `schema.json`:

```json
{
  "$schema": "./node_modules/tesso-ui/schema.json",
  "outFile": "public/tokens.css",
  "prefix": ""
}
```

`prefix` must be `""`. Components and the Tailwind bridge use plain names such as `--primary`. There is no `--tesso-` prefix. Light is `:root`. Dark is `.dark`.

`outFile` is the CSS file the project owns. `init` writes it when it is missing. `check` reads it.

An optional `registry` key is a base URL or a local folder of component JSON. Omit it to use `https://tesso.fyi/r/`. `--registry` overrides the key.

## Tokens

The starter is **41 tokens**: 18 semantic colors, `--radius`, and a structural ladder (space, type, corners, elevation, motion). Color values are raw `oklch()`. Light is `:root`. Dark is `.dark` (colors + elevation). There is no `--destructive-foreground`.

**Colors:** `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--border`, `--input`, `--ring`.

**Structure (on `:root`):** `--radius`; `--space-1`…`--space-6` (`0.25rem`…`1.5rem`); `--type-xs`…`--type-xl`; `--lead-tight`, `--lead-normal`; `--track-tight`; `--corner-tight`, `--corner-wide`, `--corner-wider` (derived from `--radius`); `--elevation`, `--elevation-lg`; `--duration`, `--ease`; `--disabled-opacity`. Elevation also has `.dark` values so depth stays visible on dark surfaces.

`--accent` is the subtle hover surface. `--primary` is the brand fill. `--ring` is a different color from `--primary`, so focus is not the same as the primary fill. `--muted-foreground` is for captions and metadata. Body copy uses `--foreground`.

These names stay outside Tailwind's theme namespaces (`--color-*`, `--font-*`, `--text-*`, `--spacing`, `--spacing-*`, `--radius-*`, `--shadow-*`, and the rest). Components use `var(--space-*)`, `var(--type-*)`, `var(--corner-*)`, and `var(--elevation*)` so they work when Tailwind is not installed. The `@theme` bridge maps them onto Tailwind namespaces when the app has Tailwind.

## Tailwind bridge

If `[package.metadata.fusor]` contains `tailwind = "web/app.css"`, `tesso init` writes this into that file (creating it, with `@import "tailwindcss"`, when it is missing). A later `init` replaces the block marked `/* tesso:theme */` and leaves the rest of the file alone.

```css
/* tesso:theme */
@theme inline {
  --color-background: var(--background);
  --color-primary: var(--primary);
  /* one --color-* line for each semantic color */
  --spacing-1: var(--space-1);
  /* … --spacing-6 */
  --text-sm: var(--type-sm);
  /* … type / leading / tracking */
  --radius-sm: var(--corner-tight);
  --radius-md: var(--radius);
  --radius-lg: var(--radius);
  --radius-xl: var(--corner-wide);
  --shadow-sm: var(--elevation);
  --shadow-md: var(--elevation-lg);
}
```

`--color-primary` points at `--primary`, and `--primary` changes under `.dark`, so `bg-primary` changes with the class. Every kept color and structural token is bridged the same way. A project with no `tailwind` key is left alone: the token file does not depend on Tailwind.

The `tailwind` key and Tailwind 4 (`fusor install` downloads it) shipped in Fusor 0.1.6.

## Registry

Each component is one JSON file in [`registry/`](registry) (for example `button.json`, `input.json`, `theme-toggle.json`). It names the component, its dependencies, the files copied into the app (path and contents), the CSS appended to `public/tesso.css`, the CSS variables it needs, and the minimum `tesso-ui` and Fusor versions. `dialog` depends on `button` and asks for the `web-sys` features `showModal()` uses, including `HtmlDialogElement`.

The file contents and CSS in that JSON come from `registry/_wave1/`, `registry/_wave2/`, or, for `button`, `card`, and `dialog`, the copies in `site/`. Edit the source, then run `node scripts/pack.mjs`. Edit the other fields in the JSON itself.

The docs site is generated from `site/public/docs/*.md` and the demos in `site/docs-demos/`. After an edit, run `npm run docs` in `site/`.

`tesso list` against the hosted registry reads `https://tesso.fyi/r/index.json`, which names the components and does not repeat their file contents. A local folder is scanned for `*.json` instead.

## Renaming old `--ft-*` variables

`tesso init --migrate` renames `--ft-*` variables that have a matching token. Any other `--ft-*` name is left as it is, and `init` lists it.

```bash
npx tesso-ui init --migrate
```

The rewrite covers `.css`, `.html`, `.rs`, `.js`, `.mjs`, and `.md` files, and skips `node_modules`, `target`, `dist`, `.git`, `.tmp`, and hidden directories. Names with a matching token:

| `--ft-*` | kept token |
| --- | --- |
| `--ft-color-bg` | `--background` |
| `--ft-color-fg` | `--foreground` |
| `--ft-color-bg-subtle` | `--card` |
| `--ft-color-bg-muted` | `--muted` |
| `--ft-color-fg-muted` | `--muted-foreground` |
| `--ft-color-border` | `--border` |
| `--ft-color-accent` | `--primary` |
| `--ft-color-accent-fg` | `--primary-foreground` |
| `--ft-color-danger` | `--destructive` |
| `--ft-color-focus-ring` | `--ring` |

`--ft-color-accent-9` stays `--ft-color-accent-9`, because the rewrite does not consume a longer name. There is no `--tesso-*` step. Without `--migrate`, `init` does not rename anything.

## Try the example

```bash
npm install
npm test
```

Then run `npm install`, `fusor install`, and `fusor dev` in [`examples/counter-themed`](examples/counter-themed), with Rust and the Fusor 0.1.7 CLI. The page shows Button, Card, and Dialog on the committed `public/tokens.css`, and a Light / Dark switch toggles `.dark`. Reset opens the dialog. Escape closes it and returns focus to Reset.

## Non-goals

No multi-brand themes, no Figma sync, no Rust token runtime, and no crates.io Fusor capability. Tokens are a CSS file you edit. The surface is intentionally small for Fusor pre-1.0.

## Site

[`site/`](site) is a Fusor app that uses Tesso: `public/tokens.css`, Button, Card, and Dialog, and `.dark` on `<html>`. The landing page and the docs for install, init, tokens, wiring, check, add, list, and each component are one HTML file. Rust reads `window.location.pathname` and hides the other sections. A full page load is the router. After `fusor build`, `node split-not-found.mjs` copies `dist/index.html` to `dist/404.html` and removes the not-found section from `index.html`, so that copy is not in the other pages. Tag names in the docs, such as `<html>` and `<dialog>`, are HTML-escaped so they stay text.

`[package.metadata.fusor]` sets `assets = { "/" = "public" }` and `assets-build = ["node", "build-registry.mjs"]`. That hook copies `registry/*.json` to `site/public/r/` and writes `index.json`, so the built site serves `https://tesso.fyi/r/button.json`. The generated `public/r/` directory is not committed.

Component templates do not contain inline SVG. [Fusor #38](https://github.com/fusor-rs/fusor/issues/38) can fail the build when a template does.

## Deploy

`git.deploymentEnabled` is `false` in both [`vercel.json`](vercel.json) and [`site/vercel.json`](site/vercel.json). That turns off Vercel's automatic Git deployments, so a push to main does not deploy to production. Production is a `v*` tag. Pull requests get a preview. Both use `vercel build` and `vercel deploy --prebuilt` from [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

The Vercel project root is `site`. `site/vercel.json` sets `outputDirectory` to `dist` and rewrites `/docs/*` component and guide pages, and `/test`, to `/index.html`. A file that exists, including `/r/button.json`, is served as itself. Any other path is `404.html`. The root `vercel.json` is the same rule for an import that has not set the root directory yet, with output `site/dist`.

The deploy job checks `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. If any one is missing it prints a notice and exits 0, so CI stays green until those secrets exist. The site pins Fusor 0.1.9. Deploy and the site CI job install that CLI with `curl -fsSL https://fusor.build/install.sh | sh -s -- v0.1.9`. CI builds the example on Fusor 0.1.7 and the site on Fusor 0.1.9.

To connect the project:

1. Import `jorgefyi/tesso` at [vercel.com/new](https://vercel.com/new). Set the Root Directory to `site`, the Framework Preset to Other, the Output Directory to `dist`, and leave the build command empty. The workflow builds with Fusor, then `vercel build` only packages `dist`.
2. In Project Settings, then Git, confirm automatic deployments are off. `vercel.json` already sets `git.deploymentEnabled` to false. A push to main does not create a production deployment.
3. Add the domain `tesso.fyi` under Project Settings, then Domains. At the registrar, point the apex at Vercel with an A record `76.76.21.21` and point `www` at `cname.vercel-dns.com`. Use the records the domain page shows if they differ.
4. The org id and project id are in `.vercel/project.json` after `vercel link` (`orgId`, `projectId`). The same values are Project Settings, then General, Project ID, and Team Settings, then General, Team ID. Create a token under Account Settings, then Tokens.
5. Add those three values as GitHub Actions repository secrets named `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. The next pull request deploys a preview. Pushing a `v*` tag deploys production.

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/jorgefyi/tesso/issues). To work on the CLI itself:

```bash
npm install
node bin/tesso.js --help
npm test
```

Tesso requires Fusor 0.1.7 or newer. Fusor is still pre-1.0.

- [fusor-rs/fusor#20](https://github.com/fusor-rs/fusor/issues/20) — `assets-build` is an argv array, not a shell command. The clearer error for a bad value is fixed in Fusor 0.1.6. The site sets `assets-build = ["node", "build-registry.mjs"]`. `tesso init` does not set that hook, and it still removes a hook that is exactly `npx tesso-ui build` or `npx fusor-tokens build`.
- [fusor-rs/fusor#21](https://github.com/fusor-rs/fusor/issues/21) — `fusor dev` running an assets hook twice is fixed in Fusor 0.1.6.
- [fusor-rs/fusor#22](https://github.com/fusor-rs/fusor/issues/22) — a Rust char literal such as `'dark'` inside a template being reported as invalid Rust tokens is fixed in Fusor 0.1.6. The example still uses a double-quoted string inside a single-quoted HTML attribute.
- [fusor-rs/fusor#24](https://github.com/fusor-rs/fusor/issues/24) — still open. `fusor add` cannot copy component source, so `tesso add` does it.
- [fusor-rs/fusor#25](https://github.com/fusor-rs/fusor/issues/25) — still open. Component tags cannot take `on:click`. Pass a callback input, or put the listener on a native element inside the component.
- [fusor-rs/fusor#26](https://github.com/fusor-rs/fusor/issues/26) — a component template being limited to one native HTML root is fixed in Fusor 0.1.6 (multiple template roots). Dialog's root is still the `<dialog>` element, and the dimmed page is `::backdrop`.
- [fusor-rs/fusor#27](https://github.com/fusor-rs/fusor/issues/27) — still open. There is no element ref. Dialog finds its `<dialog>` with `[data-tesso-dialog]` once when it opens. The same issue covers `web-sys`: fusor-core doesn't enable `HtmlDialogElement`, `HtmlElement`, `Node` or `EventTarget`, so `add dialog` adds them.
- [fusor-rs/fusor#28](https://github.com/fusor-rs/fusor/issues/28) — `<Children>` appearing once per component is fixed in Fusor 0.1.6 (named children). Card and Dialog use `<Children name="footer">`.
- [fusor-rs/fusor#29](https://github.com/fusor-rs/fusor/issues/29) — still open. `fusor build` doesn't download its tools. On a fresh machine it exits until you run `fusor install`.
- [fusor-rs/fusor#52](https://github.com/fusor-rs/fusor/issues/52) — default values for `#[input]` shipped in Fusor 0.1.7 ([#56](https://github.com/fusor-rs/fusor/pull/56)). Button's `variant` and `size` default to `primary` and `md`. `Option<&str>` only omits the HTML attribute; that shipped in Fusor 0.1.6. Dialog uses it for `aria-labelledby` and `aria-describedby`.
- [fusor-rs/fusor#38](https://github.com/fusor-rs/fusor/issues/38) — inline SVG in a component template can fail the build. Button, Card, and Dialog do not use inline SVG, and neither does the site.
- [fusor-rs/fusor#53](https://github.com/fusor-rs/fusor/issues/53) — the Fusor 0.1.6 install script's Tailwind download does not run on glibc hosts such as GitHub's Ubuntu runners. Fusor 0.1.7 fixes that ([#57](https://github.com/fusor-rs/fusor/pull/57)). The 0.1.7 check installs the CLI with `curl -fsSL https://fusor.build/install.sh | sh -s -- v0.1.7`, because a newer CLI refuses a 0.1.7 `fusor-build` pin. The site and the deploy job use `sh -s -- v0.1.9`.
- Fusor 0.1.7 wants `assets = { "/" = "public" }` and accepts `tailwind = "web/app.css"`.
- An author `display` rule on `dialog` overrides the user-agent rule `dialog:not([open]) { display: none }`. Dialog sets `display` only on `.tesso-dialog[open]`.
- A literal component attribute is `&str`, not `String`.

## License

[MIT](LICENSE)
