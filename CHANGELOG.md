# Changelog

## 0.10.0

A new look, 11 new things to add, and whole pages you can start from.

Your app keeps its colors: `update` never touches `public/tokens.css`. To move an app over:

1. Run `npx tesso-ui@latest update --diff` to see what would change in your copies, then `npx tesso-ui@latest update`.
2. If you use Tailwind, run `npx tesso-ui@latest init` to update the theme bridge.
3. For the new colors and sizes too, run `npx tesso-ui@latest init --force`. This replaces `public/tokens.css`, so save your own values first.

Update the components you have before you add a screen. Screens use inputs that are new in this version.

### Added

- Screens, which are whole pages made of components. `npx tesso-ui add` copies the page and every component it uses:
  - `sign-in`, with an email, a password, and what your server says about them.
  - `data-table`, a list people can search, filter, sort, select, and page through, with actions for each row.
  - `settings`, with a bar that saves or discards changes.
- `app-shell`, a sidebar that becomes a menu on small screens. It comes with NavLink and NavGroup.
- `popover`, a button that opens a panel with any content.
- `sheet`, a modal panel from the side or the bottom of the window.
- `icon`, 50 icons from Lucide that take the color of the text. Add your own with one CSS rule.
- `avatar`, a picture of a person or team, or their initials.
- `empty-state`, for a list or page with nothing in it.
- `pagination`, for a list of known length.
- `accordion`, sections that open and close on native `<details>`. `single` keeps one open at a time.
- Inputs for content that changes while the app runs: `live_title` and `live_description` on Card, `live_title` and `live_variant` on Alert, `live_variant` on Badge, and `live_label` on Menu.
- `label` on Button, for a button that shows only an icon.
- `indeterminate` on Checkbox, for a "select all" box.
- `autocomplete` on Input, so browsers can fill in names, emails, and passwords.
- A selected look for table rows with `aria-selected="true"`, and the class `tesso-tab-count` for a count in a tab.
- Ten starter tokens: `--control-sm`, `--control-md`, `--control-lg`, `--type-family`, `--type-2xl`, `--type-3xl`, `--space-8`, `--corner-tightest`, `--thread`, and `--destructive-foreground`. Components work without them, and `tesso check` names the ones you do not have in one warning.

### Changed

- Every component has a new flat look, with no gradients. Buttons and form controls are 28, 36, or 44px tall.
- The starter tokens are new. The brand color is a near-black that turns near-white in dark mode.
- The `quiet` button has no background until you point at it.
- Badges are tinted instead of solid. Tabs are an underlined list as wide as their container.
- Alert and Toast show an icon for their variant. Field shows one beside its error.
- Dialog lines up its footer buttons at the end.
- `tesso check` tests status colors as text on a card, not as a background.
- The Tailwind bridge maps `rounded-md` to `--corner-tight`, and adds `font-sans`, `text-2xl`, `text-3xl`, `rounded-xs`, and `destructive-foreground`.
- `tesso list` shows screens apart from components.

### Removed

- `--corner-wide` and `--corner-wider` from the starter tokens. Keep them in your file if you use them yourself, or if you keep an older copy of Button or Tabs.

### Fixed

- A Card with no title and no description no longer leaves a gap at the top.
- A Field no longer stretches when the one beside it shows an error.

## 0.9.2

Fixes for setting up a new app.

### Added

- `tesso add` and `tesso doctor` warn when your own CSS overrides components. Any rule outside a cascade layer does, even a bare `button { padding: 1rem }`.

### Changed

- `tesso init` no longer creates or edits `package.json`. Install `tesso-ui` yourself if you want to [pin its version](https://tesso.fyi/docs/start#start-pin-the-version).

### Fixed

- A new app builds after `npx tesso-ui init`. It wrote a `package.json` without a lockfile, and `fusor install` stopped with "package-lock.json is missing". If that happened to you, run `npm install`, or delete `package.json` if only Tesso used it.
- Buttons have the right padding in a new Fusor app. `tesso add` moves the starter's button rule in `public/app.css` into `@layer base`.

## 0.9.1

Better keyboard and screen reader support in Toaster and Combobox.

Run `npx tesso-ui update --diff` to see what would change in your copies.

### Added

- Combobox has a `clearable` input. It shows a Clear button that empties the value.

### Fixed

- Dismissing a toast in Toaster no longer loses keyboard focus. Focus moves to the next toast, or back to where it was after the last one.
- Toaster no longer gives each toast `role="status"` inside its live region, which made some screen readers announce it twice. Danger toasts keep `role="alert"`.
- Combobox tells screen readers when no option matches.
- `tesso add` imports only the names your page does not have yet. With `use crate::toaster::Toaster;` already there, `tesso add toast` imported `Toaster` twice and the app did not compile.

## 0.9.0

Combobox, stacked toasts, status colors, and commands to remove components and check your setup.

An app that depends on `^0.8.0` stays on 0.8. Run `npm install --save-dev tesso-ui@latest`, then `npx tesso-ui update --diff` to see what would change.

### Added

- `combobox`, a text field that filters a list of options. `ComboboxOption` works inside `<ForEach>`, and Combobox works in a Field.
- `Toaster`, which stacks several toasts, and `ToastQueue` to add them from any code. `tesso add toast` copies it next to Toast.
- Toast has a `live_title` input and a `warning` variant.
- Button has a `loading` input. It shows a spinner and ignores presses, and the button keeps focus.
- Dialog has `size`, `dismissible`, `live_title`, and `live_description` inputs. `title` and `description` can be left out.
- Link has a `router` input that sets `data-fusor-link`, a `current` input that sets `aria-current="page"`, and a `live_href` input that can follow a signal.
- Badge has `success`, `warning`, and `info` variants.
- Tooltip can go on the `left` or `right`, and works on an element with `role="button"`.
- Every component has a `class` input for your own classes.
- `--success`, `--warning`, and `--info`, so the starter has 44 tokens. An existing `tokens.css` is untouched. `tesso check` warns that the three are missing and still passes, and components fall back to `--primary` or `--destructive` until you add them.
- `tesso remove` deletes components with their styles, modules, and imports. It stops if your app still uses one or you edited it. `--force` removes it anyway.
- `tesso doctor` checks the config, tokens, `Cargo.toml`, page head, Tailwind bridge, and components. It writes nothing.
- [Forms](https://tesso.fyi/docs/forms) and [Routing](https://tesso.fyi/docs/routing) guides.
- `/llms.txt` and `/llms-full.txt`, the docs for language models.

### Changed

- `tesso add` updates an older `live.rs`, `control.rs`, or `dialog_a11y.rs` if you have not edited it, because a new component may need the new version.
- `tesso add --diff` also shows what it would change in `Cargo.toml`, the Rust files, and the page head.
- Alert uses the status colors for `info`, `success`, and `warning`, and Toast does too.
- Code samples in the docs name their language, and `/r/index.json` says more about each component.

### Fixed

- Field's error text has at least 4.5:1 contrast in the light theme (WCAG AA). It had 4.07:1.
- Dialog's panel fits narrow screens in an app without a CSS reset. Its padding and border now count toward its width, so without a reset it is slightly narrower than before.
- `tesso add` links `tesso.css` after your tokens when `outFile` has another name.
- Components no longer panic when they are created outside a browser, such as in a native server render.
- When `web-sys` comes from the workspace, `tesso add` says so and lists the features to enable.

## 0.8.1

Table, and clearer messages from `tesso add` and `tesso update`.

### Added

- `table`, a native table that scrolls on small screens, with `SortHeader` for columns people can sort by.

### Fixed

- `tesso add` ends with a link to the docs of each component you added. It used to print the same Button, Card, and Dialog snippets every time.
- `tesso update` names every component it updates. It left out one whose only old file is shared with another component, such as Input beside Textarea.

## 0.8.0

Menu and Tooltip, updates that keep your edits, and setup that links the styles for you.

An app that depends on `^0.7.0` stays on 0.7. Run `npm install --save-dev tesso-ui@latest`, then `npx tesso-ui update --diff` to see what would change. Templates written for 0.7.0 still compile.

### Added

- `tesso update` brings copied components up to date. It replaces files you never touched and keeps the ones you edited, including copies made with 0.4.1 or newer. `--diff` shows the changes and writes nothing.
- `menu`, a button that opens a list of actions, with arrow, Home, End, and letter keys.
- `tooltip`, a short description of a control on hover and keyboard focus.
- `tesso init` links `tokens.css` in `web/index.html`, before other styles.
- `tesso add theme-toggle` adds the script that applies the saved theme before the first paint.
- `tesso check` warns when `--input` or `--ring` has less than 3:1 contrast. It still passes.
- Field has a `help` input for text under the control. The control's `aria-describedby` lists the help text, then the error.
- Checkbox, Switch, and Radio Group work in a Field, with its help text, error, and required marker. They have their own label, so leave `label` off the Field.
- Checkbox, Switch, and Radio Group have an `invalid` input.

### Changed

- When `tesso add` skips a file, it says whether the file is an older version or has your edits.
- Field's `label` can be left out. The compiler no longer reports a missing one, so check that each Input, Textarea, and Select has a label.
- Checkbox, Switch, and Radio Group take their `id` from the Field around them. If a Field holds one of them next to another control, move it to its own Field, or both get the same `id`.
- Radio Group has `role="radiogroup"`. A test that finds it by the `group` role needs the new name.
- The starter `--input` is darker in the light theme (`oklch(62% 0 0)`) and lighter in the dark theme (`oklch(55% 0 0)`), so the outlines of Input, Textarea, Select, and Switch have at least 3:1 contrast (WCAG 1.4.11). An existing `tokens.css` is untouched: copy the two values into yours. If you also use `--input` or Tailwind's `bg-input` as a fill, use `--border` there to keep the old color.

## 0.7.0

Forms that validate, save, and show errors, tested by rebuilding Fusor's editor example with Tesso.

An app that depends on `^0.6.0` stays on 0.6. Run `npm install --save-dev tesso-ui@latest` for the CLI changes. Components still need only `tesso-ui` 0.5.0. A copied component changes only when you run `tesso add <component> --force`. Check `--diff` first: form controls now need `.into()` on some inputs, listed under Changed.

### Added

- Button has a `disabled` input, and a `type_name` input. `type_name="submit"` submits a form, and `on_press` is now optional.
- `Live<bool>`, an input type that can follow a signal after the component is created. `tesso add` copies it to `src/live.rs` with Button and each form control.
- `field`, a label and an error message for one Input, Textarea, or Select. It makes the control's `id` and links both to it, so a form can be on the page twice.
- Input, Textarea, and Select edit more than a `Signal<String>`: any value Fusor's `bind` accepts, including number signals and `TextField` from `fusor_std::forms`.
- Input has an `input_mode` input, for the native `inputmode`.
- `examples/editor`, Fusor's editor example rebuilt with Tesso.
- `tesso add` tells you to run `fusor install` when it changes `Cargo.toml`.

### Changed

- `value` on Input, Textarea, and Select needs `.into()`: `value="{{ state.email.clone().into() }}"`. The compiler points at each place to add it.
- Card's `title` and `description` can be left out.
- `disabled` and `invalid` are `Live<bool>` on Input, Textarea, Select, Checkbox, Radio, Radio Group, and Switch, so they can change while the page is open. If you pass either one, add `.into()`: `disabled="{{ true.into() }}"`.
- The site and the editor example run on Fusor 0.1.11. Components still need only 0.1.7.
- CLI messages no longer use em-dashes. A passing `tesso check` now starts with `ok:`, so update any script that matches the old text.

### Fixed

- `tesso init` and `tesso add` use your app's `base-path` in stylesheet links.

## 0.6.1

A new site and docs, and fixes to component colors and the checkbox.

The CLI behaves the same as 0.6.0. Components still need only `tesso-ui` 0.5.0. A copied component changes only when you run `tesso add <component> --force`.

### Changed

- The site has a new landing page, with a live token editor that runs `tesso check` in the browser. The docs are reorganized into Start, Tokens, CLI, Tailwind, and a page per component with a table of its inputs. The old guide links redirect.
- The README is shorter and links to the docs. Notes on the repo, the site, and deploys moved to `CONTRIBUTING.md`.
- Checkbox styles its native input directly. `.tesso-checkbox-control` is gone, so move any styles you put on it to `.tesso-checkbox-input`. Run `tesso add checkbox --diff`, then `--force`, to update a copied checkbox.

### Fixed

- Colors no longer shift toward pink when a component mixes a tinted color with a gray. This showed on Alert, Toast, Skeleton, and Button hover states. With the starter tokens, the warning and danger tints are slightly redder. To update a copied component, run `tesso add <component> --diff`, then `--force`.
- The checkbox focus ring is visible in forced-colors mode.

### Removed

- The `/test` page on the docs site.

## 0.6.0

Wave 2 components, and fixes to the components, the CLI, and the site.

An app that depends on `^0.5.0` stays on 0.5. Run `npm install --save-dev tesso-ui@latest` for the CLI fixes. Components still need only `tesso-ui` 0.5.0. To pick up the component fixes, run `tesso add <component> --diff`, then `--force`.

### Added

- Wave 2 registry components: `select`, `radio-group`, `tabs`, `toast`, `progress`, `link`, and `skeleton`. Each requires `tesso-ui` 0.5.0 and Fusor 0.1.7.
- `select` is a native `<select>` whose options are children; Fusor's `bind` keeps a `Signal<String>` and the chosen option in sync. `radio-group` copies RadioGroup and Radio, which share one `Signal<String>`. `tabs` copies TabList, Tab, and TabPanel, with roving focus and Arrow/Home/End keys. `toast` is a mounted live region with Dismiss, Escape, and an auto-dismiss timer that pauses on hover and focus.
- Docs pages, site demos, and `/docs/*` rewrites for each new component.
- `registry/_wave2/` authoring sources, and `scripts/pack.mjs`, which rebuilds every registry JSON file from its sources. Packed file contents use LF line endings, including the Wave 1 files that shipped with CRLF.

### Changed

- The starter light palette has more contrast between surfaces: `--background` is now 94.5% lightness, `--card` 99%, `--popover` 100%, `--border` and `--input` 88%, and `--secondary`, `--muted`, and `--accent` 96%. `--ring` is 55.6%, so the focus ring is easier to see. An existing `tokens.css` is untouched.
- Checkbox and radio outlines use `--muted-foreground`, the dialog backdrop is black at 50% in both themes, and the selected tab uses `--card`.
- The docs site is generated from its Markdown files.

### Fixed

- Alert, badge, checkbox, dialog, label, radio, switch, tabs, and toast text now gets its size, weight, and line height. The `font` shorthand they used was invalid.
- Textarea shows its signal's value. Dialog stays open when a file picker inside it is cancelled or when a text selection ends on the backdrop. Toast waits until both the pointer and focus leave. Tabs leave Alt, Ctrl, and Meta shortcuts to the browser. Theme toggles on one page stay in step, and the icon shows in forced-colors mode.
- Empty card, dialog, alert, and toast slots no longer leave a gap. A disabled switch is dimmed once, not twice.
- `tesso add` enables `web-sys` features in every form of the dependency, ignores CRLF when it compares files, and places `use` lines and the stylesheet link correctly. It reads the Fusor version from the real dependency.
- `tesso init` no longer writes duplicate Cargo keys, and puts the Tailwind bridge after imports that have modifiers.
- `tesso check` accepts more valid CSS and rejects values a browser would drop, including bad values set only on `.dark`.

### Removed

- `npm run preview`, the static page for the example.

## 0.5.0

Wave 1 components, a 41-token starter with a structural ladder, and the redesigned Button and site.

### Added

- Wave 1 registry components: `theme-toggle`, `input`, `label`, `textarea`, `checkbox`, `switch`, `badge`, `alert`, `separator`, and `spinner`.
- Docs pages and site demos for each new component. `theme-toggle` depends on `button` and copies `theme.rs` helpers.
- `registry/_wave1/` authoring sources plus `scripts/pack-wave1.mjs` to regenerate the JSON files.
- Structural design tokens beyond color + radius: `--space-1`…`--space-6`, `--type-*`, `--lead-*`, `--track-tight`, `--corner-tight|wide|wider`, `--elevation` / `--elevation-lg`, `--duration`, `--ease`, and `--disabled-opacity`. Names stay outside Tailwind theme namespaces; the `@theme` bridge maps them to `--spacing-*`, `--text-*`, `--radius-*`, and `--shadow-*`. `tesso check` requires them. Elevation also has `.dark` values. Run `tesso init --force` (or merge the new declarations into an existing `tokens.css`) and `tesso add <component> --force` to pick up component CSS that reads them.

### Changed

- Button has the new design. Primary, secondary, and danger draw their token color under a white top sheen, with a soft drop shadow and an inset edge. Secondary also keeps a `1px` `--border` ring (as an inset shadow, so the size stays the same). Quiet stays flat. md is 36px tall (`8px 12px` padding, 12px radius, 16/20 type at weight 500), sm is 28px (`4px 8px`, 8px radius), and lg is 48px. A button whose only child is an `svg` gets equal padding on every side, so an icon-only sm button is 28×28 with a 20px icon. Radii follow `--radius`. Hover mixes the variant color toward `--foreground`, and active drops the shadow and moves down 0.5px. The transition only runs under `prefers-reduced-motion: no-preference`. The base button has no border, and under `forced-colors` it draws one. The focus ring is still the `--ring` outline, so the new shadows cannot hide it. Run `tesso add button --force` to pick it up.
- Component CSS (and the site chrome where it overlapped) reads the structural tokens for spacing, type, corners, elevation, and motion instead of rem/rgba one-offs. Button sheen uses opaque-white `oklch` overlays; outer depth uses `var(--elevation)`.
- The starter theme is a neutral palette. `tesso init` writes Tailwind v4's neutral scale as raw `oklch()`, with no hue: light is a neutral-50 background, neutral-900 foreground and `--primary`, neutral-100 surfaces, and neutral-200 borders. Dark mirrors it on neutral-950, neutral-900, and neutral-800. `--destructive` is red-600 in light and red-400 in dark. Every pair still meets WCAG AA 4.5:1 in both themes. An existing `tokens.css` is untouched. Run `tesso init --force` to replace it with the new starter.
- The landing page and docs chrome match the Figma redesign: pill header, new hero, Geist Mono, and a card sidebar on docs.
- Registry components require `tesso-ui` 0.5.0. `tesso init` records the devDependency as `^0.5.0`.

## 0.4.1

Components are fetched from a registry. The docs site is a Fusor app.

### Added

- Each component is one JSON file in `registry/` (`button.json`, `card.json`, `dialog.json`). The file lists the name, dependencies, files and their contents, CSS variables, and the minimum tesso-ui and Fusor versions. `registry/components/` and `registry/registry.json` are gone. That JSON is the only copy shipped in the package.
- `tesso add` and `tesso list` read `https://tesso.fyi/r/` by default. `tesso add button` fetches `https://tesso.fyi/r/button.json`. `--registry` takes a base URL or a local folder, so CI and offline use can read a checkout. `tesso.config.json` may set the same `registry` value. The flag wins. The command prints which registry it used.
- If this CLI is older than the file's `tessoUi`, `add` writes nothing and names the version required. If `Cargo.toml` pins an older `fusor-core` than the file's `fusor`, it refuses the same way.
- If the registry cannot be reached, `add` and `list` fail and name the URL.
- A target file that already exists and differs is skipped. `add` says so and exits 0. `--diff` prints the diff and does not write. `--force` overwrites. `--overwrite` is the same as `--force`.
- `site/` is a Fusor app that uses `tokens.css`, Button, Card, and Dialog. It has a landing page and docs for install, init, check, add, and each component. An `assets-build` hook copies `registry/` to `/r/*.json` and writes an index for `tesso list`.
- `vercel.json` sets `git.deploymentEnabled` to false, so a push does not deploy, including a push to main. GitHub Actions deploys production on `v*` tags and a preview on pull requests with `vercel build` and `vercel deploy --prebuilt`. The job prints a notice and stays green when `VERCEL_TOKEN`, `VERCEL_ORG_ID`, or `VERCEL_PROJECT_ID` is missing.
- The example is checked on Fusor 0.1.7. That job installs CLI 0.1.7 with `install.sh`, because a newer CLI refuses a 0.1.7 `fusor-build` pin. The site pins Fusor 0.1.9. Deploy and the site CI job install that CLI with `curl -fsSL https://fusor.build/install.sh | sh -s -- v0.1.9`.

### Fixed

- Component CSS declares `@layer properties, theme, base, components, utilities` before its rules. Tailwind's preflight was loading afterward and, because `components` had been created first, it wiped padding, button fills, radii, and sizes.
- Button's base rule uses `font: inherit`, so it takes the page font instead of `system-ui`.
- Button focus no longer uses bare `:focus { outline: none }`. `:focus` draws `2px solid var(--ring)` with `outline-offset: 2px`; `:focus:not(:focus-visible)` clears the ring for pointer focus so keyboard users always keep a visible ring.
- The not-found section is served only for an unknown path (`404.html`). `index.html` does not include it, and the docs routes rewrite to that file.

### Changed

- Button's `variant` and `size` are optional. They default to `primary` and `md` (`#[input(default = ...)]`, Fusor 0.1.7).
- The minimum Fusor version is 0.1.7, in the registry files and in the example. Dialog's hand-written inputs derive `Inputs`, which Fusor 0.1.7 requires. The site pins `fusor-core`, `fusor-components`, and `fusor-build` to 0.1.9.
- The deploy workflow installs the Fusor CLI with `install.sh` pinned to 0.1.9. The 0.1.7 check installs CLI 0.1.7 the same way. Fusor 0.1.7 fixes the Linux musl Tailwind download.
- `tesso init` records the devDependency `tesso-ui` as `^0.4.1`.

## 0.4.0

Tokens are a CSS file the project owns.

### Breaking changes

- `tesso init` writes `public/tokens.css` (the `outFile` path) once. The 19 values are the same raw `oklch()` colors as 0.3.1, on `:root` and `.dark`. `init` does not overwrite that file. `--force` replaces it with the starter.
- `tesso build` is removed. Token JSON, the resolver, `.tesso/`, and `terrazzo.config.ts` are removed.
- `tesso.config.json` keeps `outFile` and `prefix`. `tokens`, `engine`, `themes`, and `themeAttribute` are unknown keys. There is no style-dictionary option.
- `@terrazzo/cli`, `@terrazzo/plugin-css`, and `@terrazzo/token-tools` are not dependencies, and `init` does not install them.
- `init` does not set Fusor `assets-build`. An existing hook that is exactly `npx tesso-ui build` or `npx fusor-tokens build` is removed. `assets = { "/" = "public" }` is still added when `assets` is missing.
- `tesso check` reads the CSS file. Every required token must be set on `:root`, and every color on `.dark`. Colors must be `oklch()` or `var()`. `--radius` must be a length or `var()`. Foreground and background pairs, including `--primary-foreground` on `--destructive`, must meet WCAG AA 4.5:1 in both themes. Failure prints the problem and exits non-zero.
- `tesso init --migrate` only renames matching `--ft-*` names in project source and lists the names it left alone. It does not move folders or rewrite an older config.
- `tesso init` records the devDependency `tesso-ui` as `^0.4.0`.

## 0.3.1

Docs patch. `themeAttribute` is ignored. Light and dark CSS are unchanged.

### Changed

- The README opening describes Tesso as a CLI that copies accessible components and plain CSS design tokens into a Fusor project, so you own and edit the code.
- The README matches what 0.3.0 shipped: no `--tesso-` prefix, 19 plain tokens as raw `oklch()` on `:root` and `.dark`, an `@theme inline` bridge when Fusor sets `tailwind`, component CSS in `@layer components` so a utility overrides a component rule without `!important`, Card and Dialog `footer` slots, Fusor 0.1.6 or newer, and literal spacing, type, and shadows.
- `npx tesso-ui init --migrate` is documented as renaming only `--ft-*` names that have a matching token, and listing the rest.
- Fusor notes match the 0.3.0 release: #20, #21, #22, #26, and #28 are fixed in Fusor 0.1.6. #23, #24, #25, #27, and #29 stay open. [#52](https://github.com/fusor-rs/fusor/issues/52) and [#53](https://github.com/fusor-rs/fusor/issues/53) are included.
- `themeAttribute` is no longer written. A config that still sets it is ignored. Light stays on `:root` and dark on `.dark`.
- `tesso init` records the devDependency `tesso-ui` as `^0.3.1`.
- The button note says there's no `--destructive-foreground`; the danger button uses `--primary-foreground` for its text.
- No starter colors or component code match a published palette. `--radius` stays `0.625rem`, a common value, so no notice file is included.

## 0.3.0

Plain token names and a Tailwind bridge. 0.2.0 used a `--tesso-` prefix. There is no migration for that name.

### Breaking changes

- The default prefix is empty. Custom properties are `--background`, `--primary`, and `--radius`, not `--tesso-background`. A custom prefix still prefixes the token file (`--brand-background`). `tesso add` requires an empty prefix because the copied components use the plain names.
- Light values live on `:root`. Dark values live on `.dark`. `tokens.css` no longer emits `@media (prefers-color-scheme: dark)` or a `[data-theme]` selector. The app puts `.dark` on `<html>`.
- The starter is these 19 tokens: `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`. Values are raw `oklch()` (and `0.625rem` for `--radius`). There is no `--destructive-foreground`, and no `--success`, `--warning`, `--subtle-foreground`, `--border-strong`, `--elevation-*`, `--space-*`, `--family-*`, `--type-size-*`, `--weight-*`, `--line-height-*`, `--gray-*`, or `--palette-*`.
- `tesso init --migrate` still moves `.fusor-tokens/` and, when the old prefix was `ft` or there was no config, rewrites `--ft-*` names that have a kept token (`--ft-color-bg` → `--background`, `--ft-color-accent` → `--primary`), not to `--tesso-*`. Names with no kept token stay as they are, and `init` lists them. A custom prefix is kept and `--ft-` is not rewritten. Token JSON is not rewritten. A full fusor-tokens JSON file still contains ids that are not in this set; those ids are not given new names, and a name that would collide with a Tailwind theme namespace fails `check` and `build`.
- New apps get `assets = { "/" = "public" }`, which Fusor 0.1.6 requires. An existing `assets = "public"` string is left alone.
- Card and Dialog take a `footer` named child. Dialog sets `aria-labelledby` and `aria-describedby` only when the title or description is non-empty. Named children and optional attributes require Fusor 0.1.6 or newer. Button, Card, and Dialog all build on that release.
- Component CSS is wrapped in `@layer components`. Spacing, type, and shadows in those rules are literals. The danger button uses `--primary-foreground` for its text because there is no `--destructive-foreground`.
- Tesso requires Fusor 0.1.6 or newer.

### Added

- `tesso init` reads `tailwind = "web/app.css"` from `[package.metadata.fusor]` and writes `@theme inline` mappings (`--color-primary: var(--primary)` for each kept color, and `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl` from `--radius`). `bg-primary` follows `.dark`. The token file itself never sets Tailwind's `--color-*`, `--radius-*`, `--font-*`, `--shadow-*`, or `--spacing` namespaces.
- A token name that would collide with a Tailwind theme namespace fails `check` and `build`.

## 0.2.0

Tesso copies accessible Fusor components and keeps the 0.1 token pipeline. The npm package is `tesso-ui`. The binary is `tesso`.

### Breaking changes

- The package name is `tesso-ui` instead of `fusor-tokens`. The `fusor-tokens` binary is gone. The only binary is `tesso`, so `npx tesso-ui` and `tesso` both run it.
- `fusor-tokens.config.json` is now `tesso.config.json`. `$schema` points at `tesso-ui`.
- The pipeline directory `.fusor-tokens/` is now `.tesso/`.
- The default CSS prefix is `tesso` (`--tesso-`) instead of `ft` (`--ft-`). `tesso init --migrate` rewrites `--ft-` in `.css`, `.html`, `.rs`, `.js`, `.mjs`, and `.md` when the old prefix was `ft` or there was no config. A custom prefix is kept and those references are not rewritten. Token JSON is not rewritten.
- `tesso build` and `tesso check` do not migrate. If `.fusor-tokens/` or `fusor-tokens.config.json` is still present they error and tell you to run `tesso init --migrate`.
- The Fusor `assets-build` argv is `["npx", "tesso-ui", "build"]`.
- The npm devDependency name written by `init` is `tesso-ui`.
- Generated CSS is marked `Generated by tesso.`

### Added

- `tesso add <component...>` copies Button, Card, and Dialog into the app. `--overwrite` replaces existing files. Without it, an existing file is refused and that component is not written.
- `tesso list` prints the built-in registry.
- Dialog uses a native `<dialog>` and `showModal()`. When one dialog opens another, Escape closes only the top dialog. The page behind is inert, the dialog renders in the top layer, and focus returns to the opener even when that control never took focus. It sets `role="dialog"`, `aria-modal`, `aria-labelledby`, and `aria-describedby`.
- `tesso.config.json` may set `registry` to an http(s) URL. Fetching that URL is not implemented yet; the error names the built-in document, which has the same shape.

## 0.1.1

Documentation refresh. No token or CLI behavior change.

## 0.1.0

First release of the token pipeline that wrote `public/tokens.css` for Fusor, with light and dark themes.
