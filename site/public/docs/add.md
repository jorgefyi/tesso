# Add

`tesso add` reads one JSON file per component from a single base URL. The default is `https://tesso.fyi/r/`, so button is [/r/button.json](/r/button.json). The command prints the registry it used.

`--registry` takes that base URL or a local folder. CI, tests, and offline use pass a checkout, for example `--registry ../registry`. `tesso.config.json` can set the same `registry` value. The flag wins.

```
npx tesso-ui add button card dialog
npx tesso-ui add input label checkbox
npx tesso-ui add select tabs toast
npx tesso-ui add button --diff
npx tesso-ui add button --force
npx tesso-ui add button --registry ../registry
```

For each component, `add` copies HTML and Rust into the app, appends CSS to `public/tesso.css`, declares the module in `src/lib.rs`, and adds a `use` in `src/app.rs` when those files exist. It links `/tesso.css` after `/tokens.css` when that link is missing. Dependencies are fetched first (dialog and theme-toggle pull in button). Dialog also enables the `web-sys` features `showModal()` needs. An unknown name writes nothing.

- A missing file is written. An identical file is kept.
- A file that already exists and differs is skipped. add says so and exits 0.
- `--diff` prints the diff and does not write. `--force` overwrites. `--overwrite` is the same flag.
- If this CLI is older than the file’s minimum tesso-ui version, add writes nothing and names the version it needs.
- If `Cargo.toml` depends on an older `fusor-core` than the file’s minimum Fusor version, it refuses the same way.
- If `outFile` is missing a token the component needs, add refuses and names it.
- If the registry cannot be reached, add fails and names the URL.

Component CSS is wrapped in `@layer components`, and each file first declares `@layer properties, theme, base, components, utilities`, so Tailwind preflight cannot wipe padding and fills when `tesso.css` is linked before Tailwind. Components require an empty `prefix`, because they read variables such as `--primary`.

See [List](/docs/list) for the same registry.
