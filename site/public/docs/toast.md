# Toast

A short message in the corner that goes away on its own. Use [Alert](/docs/alert) for one that stays.

```
npx tesso-ui add toast
```

```
<Toast open="{{ state.saved.clone() }}" title="Saved" variant="success">
  <p>Your settings were updated.</p>
</Toast>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | `Signal<bool>` | required | Set to true to show it. Closing sets it to false |
| `title` | `&'static str` | `""` | Leave empty to hide the title |
| `variant` | `&'static str` | `"info"` | `info`, `success`, or `danger` |
| `duration_ms` | `i32` | `5000` | Milliseconds before it closes. `0` keeps it open |

## Accessibility

The timer pauses while the pointer or focus is on the toast. Escape closes it when focus is inside. Danger uses `role="alert"` and the others use `role="status"`.

Keep the component on the page and change `open`. Screen readers only announce a region that was already there.
