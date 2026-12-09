# Check

`tesso check` reads the CSS file named by `outFile` (default `public/tokens.css`). It does not write the file. A failure names the token and the theme and exits non-zero.

- Every required token is set on `:root`, and every color on `.dark`.
- Colors are `oklch()` or a `var()` that resolves to one. `--radius` and the structural ladder (`--space-*`, `--type-*`, `--corner-*`, and the rest) are lengths, numbers, times, easings, or elevation shadows — see [Tokens](/docs/tokens).
- Elevation is set on `:root` and `.dark`. Other structural tokens stay on `:root`.
- Foreground and background pairs meet WCAG AA 4.5:1 in both themes, including `--primary-foreground` on `--destructive`.

```
npx tesso-ui check
```
