# Badge

A small status label. It is not interactive.

```
npx tesso-ui add badge
```

```
<Badge variant="default">New</Badge>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `variant` | `&'static str` | `"default"` | `default`, `secondary`, `outline`, `success`, `warning`, `info`, or `danger` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Status colors

`success`, `warning`, `info`, and `danger` are solid. They use the `--success`, `--warning`, `--info`, and `--destructive` [tokens](/docs/tokens), with `--primary-foreground` for the text. If your token file has no status colors, `success` and `info` use `--primary`, and `warning` uses `--destructive`.

Color alone does not reach everyone, so say the status in the text too.
