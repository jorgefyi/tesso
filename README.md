# Tesso

[![npm](https://img.shields.io/npm/v/tesso-ui)](https://www.npmjs.com/package/tesso-ui)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/jorgefyi/tesso/blob/main/LICENSE)

Accessible components and plain CSS design tokens that live in your [Fusor](https://github.com/fusor-rs/fusor) app. Tesso copies the source into your project, and you can change any of it.

[Website](https://tesso.fyi) · [Get started](https://tesso.fyi/docs/start) · [Components](https://tesso.fyi/docs/components)

## Quick start

You need a Fusor app on 0.1.7 or newer, and Node 20 or newer to run the CLI. In the app root:

```bash
npm install --save-dev tesso-ui
npx tesso-ui init
npx tesso-ui add button
```

Link the tokens in `<head>`. `add` links the component styles for you.

```html
<link rel="stylesheet" href="/tokens.css" />
```

Then use the component, where `save` is an `Rc<dyn Fn()>` on your app:

```html
<Button on_press="{{ state.save.clone() }}">Save</Button>
```

The [Start guide](https://tesso.fyi/docs/start) has the full example, including dark mode.

## What you get

**Source you own.** `add` writes an HTML file, a Rust file, and a block of CSS. Run it again to update: files you changed are skipped, `--diff` shows what is different, and only `--force` overwrites them.

**Tokens in one CSS file.** `public/tokens.css` holds 41 variables for color, space, type, corners, elevation, and motion, with light and dark values. There is no build step. Tailwind is optional.

**A contrast check.** `npx tesso-ui check` fails when a token is missing or invalid, or when a text pair drops below WCAG AA 4.5:1 in either theme. It never changes the file, so you can run it in CI.

**20 components:**

| | |
| --- | --- |
| Actions | Button, Link, Theme Toggle |
| Forms | Input, Textarea, Select, Checkbox, Radio Group, Switch, Label |
| Feedback | Alert, Toast, Progress, Spinner, Skeleton |
| Structure | Card, Dialog, Tabs, Separator, Badge |

## Commands

| Command | What it does |
| --- | --- |
| `npx tesso-ui init` | Writes the token file and config, and sets up `Cargo.toml` |
| `npx tesso-ui add <name>` | Copies components and what they depend on |
| `npx tesso-ui list` | Prints the available components |
| `npx tesso-ui check` | Checks the token file |

Flags and configuration are in the [CLI docs](https://tesso.fyi/docs/cli).

## What it leaves out

Tesso has no token build step, no themes beyond light and dark, no Figma sync, and no Rust token runtime. Fusor is not 1.0 yet, so expect changes.

## Moving from `--ft-*` variables

`npx tesso-ui init --migrate` renames these in your project's CSS, HTML, Rust, JavaScript, and Markdown files. It lists any other `--ft-*` name and leaves it alone.

| Old name | New name |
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

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](https://github.com/jorgefyi/tesso/blob/main/CONTRIBUTING.md) covers the repo, the site, and releases.

## License

[MIT](https://github.com/jorgefyi/tesso/blob/main/LICENSE)
