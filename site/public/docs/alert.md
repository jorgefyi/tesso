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
| `live_variant` | `Live<String>` | `String::new().into()` | A variant that can [follow a signal](/docs/components#components-values-that-change). Replaces `variant` unless it is empty |
| `live_title` | `Live<String>` | `String::new().into()` | The same for `title` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## An alert that changes

Keep the alert on the page, and change what it says. The title, the colors, the icon, and the role all follow.

```
<Alert live_variant="{{ state.deploy_variant().into() }}" live_title="{{ state.deploy_title().into() }}">
  <p>Version 42</p>
</Alert>
```

```
// In your state: failed: signal(false)
fn deploy_variant(&self) -> Derived<String> {
    let failed = self.failed.clone();
    derived(move || if failed.get() { "danger" } else { "success" }.to_owned())
}
```

## Colors

Each variant has an icon, and tints its border and background with one [token](/docs/tokens): `--info`, `--success`, `--warning`, or `--destructive` for `danger`. If your token file has no status colors, `info` and `success` use `--primary`, and `warning` uses `--destructive`.

## Accessibility

Danger uses `role="alert"`, which interrupts a screen reader. The other variants use `role="status"`, which waits.
