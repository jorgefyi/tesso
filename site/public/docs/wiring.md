# Wiring

After `tesso init`, point Fusor at `public/` and link the stylesheets. `init` writes the assets map when it is missing; it does not add the `<link>` tags.

```
[package.metadata.fusor]
assets = { "/" = "public" }
tailwind = "web/app.css"
output = "dist"
base-path = "/"
```

Fusor 0.1.7 wants `assets` as a map and accepts `tailwind`. Link tokens before component CSS, and component CSS before Tailwind, so `@layer` and preflight stay in the right order:

```
<link rel="stylesheet" href="/tokens.css" />
<link rel="stylesheet" href="/tesso.css" />
<link rel="stylesheet" href="/app.css" />
```

Put `.dark` on `<html>` in the app. `tokens.css` does not read `prefers-color-scheme`. Apply a stored choice, or the OS setting, before first paint so the first frame matches:

```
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
```

An explicit `light` choice stays light even when the OS is dark. Use Fusor `class:name` for component state, not for the theme switch. [Theme Toggle](/docs/theme-toggle) persists `theme` in `localStorage` and toggles `.dark`.

When `tailwind` is set, `tesso init` writes a `/* tesso:theme */` `@theme inline` bridge into that stylesheet (creating the file with `@import "tailwindcss"` when it is missing). Later init replaces only that marked block. `--color-primary` points at `--primary`, which changes under `.dark`, so `bg-primary` follows the class. No `tailwind` key means the project is left alone: tokens do not depend on Tailwind.

`tesso.config.json` keeps `outFile` (default `public/tokens.css`) and `prefix` (must be `""`). An optional `registry` key is a base URL or local folder; omit it for `https://tesso.fyi/r/`.

See `examples/counter-themed` for Cargo metadata, HTML links, a FOUC script, and a Rust ThemeToggle.
