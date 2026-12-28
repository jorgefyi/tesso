# Alert

An inline message that stays on the page. Use [Toast](/docs/toast) for one that goes away.

```
npx tesso-ui add alert
```

```
<Alert variant="warning" title="Heads up">
  <p>Check failed on a foreground/background pair.</p>
</Alert>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `variant` | `&'static str` | `"info"` | `info`, `success`, `warning`, or `danger` |
| `title` | `&'static str` | `""` | Leave empty to hide the title |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Colors

Each variant tints its border and background with one [token](/docs/tokens): `--info`, `--success`, `--warning`, or `--destructive` for `danger`. If your token file has no status colors, `info` and `success` use `--primary`, and `warning` uses `--destructive`.

## Accessibility

Danger uses `role="alert"`, which interrupts a screen reader. The other variants use `role="status"`, which waits.
