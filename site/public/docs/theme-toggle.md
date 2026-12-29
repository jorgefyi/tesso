# Theme Toggle

An icon button that switches between light and dark.

```
npx tesso-ui add theme-toggle
```

```
<ThemeToggle></ThemeToggle>
<ThemeToggle size="sm"></ThemeToggle>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Notes

It toggles `.dark` on `<html>` and saves the choice as `theme` in `localStorage`. `add` also puts a script in the `<head>` of `web/index.html`, so the saved theme applies before the first paint. It leaves your page alone if it already reads that key.

Adding it also adds [Button](/docs/button), for its styles.
