# Theme Toggle

Icon button that toggles `.dark` on `<html>` and writes `theme` to `localStorage`. Shows the moon in light mode and the sun in dark mode. `size` is `sm`, `md` (default), or `lg` — same scale as Button. Adding it also adds button, which it depends on for styles.

Put the FOUC theme script from [Wiring](/docs/wiring) in `web/index.html` so the first paint matches the stored or OS preference. `tokens.css` does not read `prefers-color-scheme`.

```
<ThemeToggle></ThemeToggle>
<ThemeToggle size="sm"></ThemeToggle>
```
