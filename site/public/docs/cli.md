# CLI

Run these from the app root. `npx tesso-ui` and `tesso` are the same program.

## init

```
npx tesso-ui init
```

Sets up a project. It writes these, and keeps any that already exist:

- `tesso.config.json`
- `public/tokens.css`, with the 41 starter [tokens](/docs/tokens)
- a `tesso-ui` devDependency in `package.json`
- the `assets` key in `Cargo.toml`
- the [Tailwind](/docs/tailwind) bridge, when your app uses Tailwind

It does not add stylesheet links. [Start](/docs/start) shows where they go.

## add

```
npx tesso-ui add button card dialog
```

Copies components and anything they depend on. For each one, `add`:

- writes its HTML and Rust files
- appends its styles to `public/tesso.css`, and links that file if needed
- declares the module in `src/lib.rs` and imports it in `src/app.rs`
- enables the `web-sys` features it uses

If that changes `Cargo.toml`, `add` tells you to run `fusor install`. Fusor does not build until you do.

It writes nothing if a name is unknown, a token the component reads is missing, or your `tesso-ui` or Fusor version is too old.

## Update a component

Run `add` again. A file you have changed is skipped, and the command still exits 0. Compare first:

```
npx tesso-ui add button --diff
```

`--diff` writes nothing. Lines with `-` are yours and lines with `+` are from the registry. To replace your files with the registry version:

```
npx tesso-ui add button --force
```

`--force` discards your edits to those files, so commit first.

## check

```
npx tesso-ui check
```

Reads your token file and exits non-zero if something is wrong. It never changes the file, so it is safe to run in CI. It requires:

- every token on `:root`, and every color and elevation on `.dark`
- `oklch()` colors, or a `var()` that resolves to one
- valid lengths, numbers, times, easings, and shadows
- 4.5:1 contrast (WCAG AA) for every [text pair](/docs/tokens), in both themes

## list

```
npx tesso-ui list
```

Prints the components in the registry.

## Flags

| Flag | Works with | What it does |
| --- | --- | --- |
| `--diff` | `add` | Prints the differences and writes nothing |
| `--force` | `add`, `init` | Overwrites changed component files, or resets `tokens.css` to the starter |
| `--migrate` | `init` | Renames old `--ft-*` variables in your project to the current token names, and lists any it cannot match |
| `--registry` | `add`, `list` | Reads components from another URL or a local folder |
| `--cwd` | all | Runs in another app root |
| `--help` | all | Prints the commands and flags |
| `--version` | all | Prints the CLI version |

## Configuration

`tesso.config.json` holds three keys:

| Key | Default | What it does |
| --- | --- | --- |
| `outFile` | `public/tokens.css` | The token file `init` writes and `check` reads |
| `prefix` | `""` | Must stay empty. Components read plain names such as `--primary` |
| `registry` | `https://tesso.fyi/r/` | Where `add` and `list` look. The `--registry` flag wins |

The registry is one JSON file per component, such as [button.json](/r/button.json).
