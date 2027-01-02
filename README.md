# Tesso

[![npm](https://img.shields.io/npm/v/tesso-ui)](https://www.npmjs.com/package/tesso-ui)

Accessible components and CSS design tokens for [Fusor](https://github.com/fusor-rs/fusor) apps. Tesso copies the source into your project, so you can change any of it.

[Website](https://tesso.fyi) · [Docs](https://tesso.fyi/docs/start) · [Components](https://tesso.fyi/docs/components)

## Quick start

You need a Fusor app on 0.1.7 or newer, and Node 20 or newer to run the CLI. In the app root:

```bash
npx tesso-ui init
npx tesso-ui add button
```

`init` and `add` link the stylesheets in `web/index.html`. Then use the component. `save` is an `Rc<dyn Fn()>` on your app:

```html
<Button on_press="{{ state.save.clone() }}">Save</Button>
```

The [Start guide](https://tesso.fyi/docs/start) has the full example, including dark mode.

## Components

| | |
| --- | --- |
| Actions | Button, Menu, Link, Theme Toggle |
| Forms | Field, Input, Textarea, Select, Combobox, Checkbox, Radio Group, Switch, Label |
| Feedback | Alert, Toast, Tooltip, Progress, Spinner, Skeleton, Empty State |
| Structure | Card, Dialog, Tabs, Table, Accordion, Pagination, Separator, Badge, Avatar, Icon |
| Layout | App Shell, Sheet, Popover |
| Screens | Sign In, Data Table, Settings |

Each one is an HTML file, a Rust file, and a block of CSS. `npx tesso-ui update` brings them up to date and keeps the files you edited. `npx tesso-ui remove` deletes the ones you no longer need, and `npx tesso-ui doctor` checks the whole setup.

## Tokens

`public/tokens.css` holds 52 CSS variables for color, space, type, corners, elevation, and motion, with light and dark values. The colors include `--success`, `--warning`, and `--info` for status. There is no build step, and Tailwind is optional.

`npx tesso-ui check` fails if a token is missing or invalid, or if a text pair has less than 4.5:1 contrast (WCAG AA) in either theme. It warns when control outlines or the focus ring are hard to see, or a status color is missing or hard to read. It never changes the file, so you can run it in CI.

## Contributing

See [CONTRIBUTING.md](https://github.com/jorgefyi/tesso/blob/main/CONTRIBUTING.md).

## License

[MIT](https://github.com/jorgefyi/tesso/blob/main/LICENSE)
