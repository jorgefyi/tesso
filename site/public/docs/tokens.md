# Tokens

The starter is 41 plain CSS variables with no `--tesso-` prefix: 18 semantic colors, `--radius`, and a structural ladder. Values live in the file named by `outFile` (default `public/tokens.css`). Light is `:root`. Dark is `.dark`. There is no `--destructive-foreground`. There is no token build step — edit the file and commit it.

**Colors (on `:root` and `.dark`):** `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--border`, `--input`, `--ring`.

**Structure (on `:root`):** `--radius`; `--space-1`…`--space-6`; `--type-xs`…`--type-xl`; `--lead-tight`, `--lead-normal`; `--track-tight`; `--corner-tight`, `--corner-wide`, `--corner-wider`; `--elevation`, `--elevation-lg`; `--duration`, `--ease`; `--disabled-opacity`. Elevation also has `.dark` values so depth stays visible on dark surfaces.

`--accent` is the subtle hover surface. `--primary` is the brand fill. `--ring` is a different color from `--primary`, so focus is not the same as the primary fill. Body copy uses `--foreground`; captions use `--muted-foreground`. The danger button uses `--primary-foreground` on `--destructive`.

These names stay outside Tailwind theme namespaces. Components read `var(--space-*)`, `var(--type-*)`, `var(--corner-*)`, and `var(--elevation*)` so they work without Tailwind. When the app has Tailwind, the `@theme` bridge maps them onto utilities such as `bg-primary` — see [Wiring](/docs/wiring).

Edit a value, then validate:

```
npx tesso-ui check
```

`check` requires every token on `:root`, every color and elevation on `.dark`, `oklch()` (or a resolving `var()`) for colors, and WCAG AA 4.5:1 for these pairs in both themes:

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
