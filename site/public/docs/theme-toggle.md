# Theme Toggle

Segmented Light/Dark control. It toggles `.dark` on `<html>` and writes `theme` to `localStorage`. Adding it also adds button, which it depends on for styles.

Put the FOUC theme script from [Wiring](/docs/wiring) in `web/index.html` so the first paint matches the stored or OS preference. `tokens.css` does not read `prefers-color-scheme`.

```
<ThemeToggle></ThemeToggle>
```
