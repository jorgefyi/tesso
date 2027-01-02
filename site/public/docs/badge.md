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
| `live_variant` | `Live<String>` | `String::new().into()` | A variant that can [follow a signal](/docs/components#components-values-that-change). Replaces `variant` unless it is empty |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Status colors

`success`, `warning`, `info`, and `danger` have a light tint of one color, with text in the same color. They use the `--success`, `--warning`, `--info`, and `--destructive` [tokens](/docs/tokens). If your token file has no status colors, `success` and `info` use `--primary`, and `warning` uses `--destructive`.

Color alone does not reach everyone, so say the status in the text too.

## A status that changes

Write changing text inside the badge, and pass `live_variant` for its color:

```
<Badge live_variant="{{ state.deploy_variant().into() }}">{{ state.deploy_status() }}</Badge>
```

`deploy_variant` returns a `Derived<String>`, such as `"success"` or `"danger"`.
