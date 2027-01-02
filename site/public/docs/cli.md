# CLI

Run these from the app root. `npx tesso-ui` and `tesso` are the same program.

## init

```
npx tesso-ui init
```

Sets up a project. It writes these, and keeps any that already exist:

- `tesso.config.json`
- `public/tokens.css`, with the 52 starter [tokens](/docs/tokens)
- the `assets` key in `Cargo.toml`
- the [Tailwind](/docs/tailwind) bridge, when your app uses Tailwind

It also links the tokens in `web/index.html`, before your other styles. If it cannot, it prints the link to add.

## add

```
npx tesso-ui add button card dialog
```

Copies components and anything they depend on. For each one, `add`:

- writes its HTML and Rust files
- appends its styles to `public/tesso.css`, and links that file if needed
- declares the module in `src/lib.rs` and imports it in `src/app.rs`. If another file owns the template, move the import there
- enables the `web-sys` features it uses
- moves the button rule of a new Fusor app in `public/app.css` into `@layer base`, so it does not [override components](/docs/start#start-keep-your-own-styles-in-a-layer)

If that changes `Cargo.toml`, `add` tells you to run `fusor install`. Fusor does not build until you do.

It ends with a link to the docs of each component, and prints any step it could not do for you.

If a file already differs from the registry, `add` skips it. The exception is a file several components share, `src/live.rs`, `src/control.rs`, or `src/dialog_a11y.rs`: `add` updates an older copy that you have not edited, because new components may need it.

It writes nothing if a name is unknown, a token the component reads is missing, or your `tesso-ui` or Fusor version is too old.

## update

```
npx tesso-ui update
```

Brings every component in your app up to date, or only the ones you name. It replaces the files you never touched and keeps the ones you edited, even if you copied them with an older Tesso.

If you edited a component's HTML or Rust, all of that component stays as it is, because its files work together. If you edited only its styles, just the styles stay.

To see the changes first, without writing anything:

```
npx tesso-ui update --diff
```

Inputs can change between versions, so run `fusor check` after an update.

To compare a component you edited with the registry, use `add`. Lines with `-` are yours and lines with `+` are from the registry:

```
npx tesso-ui add button --diff
```

`npx tesso-ui add button --force` replaces your files and discards your edits, so commit first.

## remove

```
npx tesso-ui remove card dialog
```

Deletes components: their HTML and Rust files, their styles in `public/tesso.css`, their modules in `src/lib.rs`, and their imports in `src/app.rs`. Shared files stay while anything else needs them.

It stops and removes nothing when your app still uses a component, another component needs it, or you edited its files. It tells you which. To remove it anyway, and lose your edits:

```
npx tesso-ui remove card --force
```

The `web-sys` features stay in `Cargo.toml`, in case other code uses them.

## check

```
npx tesso-ui check
```

Reads your token file and exits non-zero if something is wrong. It never changes the file, so it is safe to run in CI. It requires:

- every token on `:root`, and every color and elevation on `.dark`, except the [newer ones](/docs/tokens#tokens-older-token-files)
- `oklch()` colors, or a `var()` that resolves to one
- valid lengths, numbers, times, easings, and shadows
- 4.5:1 contrast (WCAG AA) for every [text pair](/docs/tokens), in both themes

It also warns, without failing, when `--input` or `--ring` has less than 3:1 contrast with the page, cards, or popovers. Below that, control outlines and the focus ring are hard to see. It warns the same way when a status color is missing, is not `oklch()`, or is hard to read on a card, and when your file does not have the newer tokens.

## doctor

```
npx tesso-ui doctor
```

Looks over the whole app and lists errors, warnings, and what is fine. It writes nothing, and exits non-zero when it finds an error. It looks at:

- `tesso.config.json`, and the tokens, with the same rules as `check`
- the Fusor version, the `assets` key, and the `web-sys` features in `Cargo.toml`
- the stylesheet links and scripts in the page head
- the [Tailwind](/docs/tailwind) bridge, when your app uses Tailwind
- your own CSS, for rules that [override components](/docs/start#start-keep-your-own-styles-in-a-layer)
- each component: up to date, old, edited, or missing files

To compare with another registry, pass `--registry` with a URL or a local folder.

## list

```
npx tesso-ui list
```

Prints the components and the [screens](/docs/components#components-screens) in the registry, and what each one needs.

## Flags

| Flag | Works with | What it does |
| --- | --- | --- |
| `--diff` | `add`, `update` | Prints the differences and writes nothing |
| `--force` | `add`, `init`, `remove` | Overwrites changed component files, resets `tokens.css` to the starter, or removes components that are used or edited |
| `--migrate` | `init` | Renames old `--ft-*` variables in your project to the current token names, and lists any it cannot match |
| `--registry` | `add`, `update`, `remove`, `doctor`, `list` | Reads components from another URL or a local folder |
| `--cwd` | all | Runs in another app root |
| `--help` | all | Prints the commands and flags |
| `--version` | all | Prints the CLI version |

## Configuration

`tesso.config.json` holds three keys:

| Key | Default | What it does |
| --- | --- | --- |
| `outFile` | `public/tokens.css` | The token file `init` writes and `check` reads |
| `prefix` | `""` | Must stay empty. Components read plain names such as `--primary` |
| `registry` | `https://tesso.fyi/r/` | Where `add`, `update`, `remove`, `doctor`, and `list` look. The `--registry` flag wins |

The registry is one JSON file per component, such as [button.json](/r/button.json).
