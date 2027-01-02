# Tailwind

Tailwind is optional. Components and tokens are plain CSS and work without it.

If your app uses Tailwind, name its stylesheet in `Cargo.toml` before you run `init`:

```
[package.metadata.fusor]
tailwind = "web/app.css"
```

`init` then adds a marked block that maps the tokens to Tailwind's theme. This is part of it:

```
/* tesso:theme */
@theme inline {
  --color-primary: var(--primary);
  --spacing-4: var(--space-4);
  --radius-lg: var(--radius);
  --shadow-sm: var(--elevation);
}
```

Utilities such as `bg-primary` now read your tokens and follow `.dark`. Running `init` again replaces only that block. Fusor links the compiled stylesheet, so do not add a link for it.

## Override a component

Component styles sit in Tailwind's `components` layer, so your own utilities win without `!important`.
