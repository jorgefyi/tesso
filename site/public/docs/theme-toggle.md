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

## Notes

It toggles `.dark` on `<html>` and saves the choice as `theme` in `localStorage`. Add the script from [Start](/docs/start) so the saved theme applies before the first paint.

Adding it also adds [Button](/docs/button), for its styles.
