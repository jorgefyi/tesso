# Tesso

[![npm](https://img.shields.io/npm/v/tesso-ui)](https://www.npmjs.com/package/tesso-ui)

Accessible components and CSS design tokens for [Fusor](https://github.com/fusor-rs/fusor) apps. Tesso copies the source into your project, so you can change any of it.

[Website](https://tesso.fyi) · [Docs](https://tesso.fyi/docs/start) · [Components](https://tesso.fyi/docs/components)

## Quick start

You need a Fusor app on 0.1.7 or newer, and Node 20 or newer to run the CLI. In the app root:

```bash
npm install --save-dev tesso-ui
npx tesso-ui init
npx tesso-ui add button
```

Link the tokens in `<head>`, before other styles. `add` links the component styles for you.

```html
<link rel="stylesheet" href="/tokens.css" />
```

Then use the component. `save` is an `Rc<dyn Fn()>` on your app:

```html
<Button on_press="{{ state.save.clone() }}">Save</Button>
```

The [Start guide](https://tesso.fyi/docs/start) has the full example, including dark mode.

## Components

| | |
| --- | --- |
| Actions | Button, Link, Theme Toggle |
| Forms | Field, Input, Textarea, Select, Checkbox, Radio Group, Switch, Label |
| Feedback | Alert, Toast, Progress, Spinner, Skeleton |
| Structure | Card, Dialog, Tabs, Separator, Badge |

Each one is an HTML file, a Rust file, and a block of CSS. To update a component, run `add` again. It skips files you changed: `--diff` shows the differences, and `--force` overwrites your version.

## Tokens

`public/tokens.css` holds 41 CSS variables for color, space, type, corners, elevation, and motion, with light and dark values. There is no build step, and Tailwind is optional.

`npx tesso-ui check` fails if a token is missing or invalid, or if a text pair has less than 4.5:1 contrast (WCAG AA) in either theme. It never changes the file, so you can run it in CI.

## Contributing

See [CONTRIBUTING.md](https://github.com/jorgefyi/tesso/blob/main/CONTRIBUTING.md).

## License

[MIT](https://github.com/jorgefyi/tesso/blob/main/LICENSE)
