# Checkbox

A checkbox with a label, for values submitted with a form. Use [Switch](/docs/switch) for settings that apply right away.

```
npx tesso-ui add checkbox
```

```
<Checkbox checked="{{ state.tos.clone() }}">Accept the terms</Checkbox>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Sets the native `id` |
| `name` | `&'static str` | `""` | Form field name |
| `checked` | `Signal<bool>` | required | Holds the state |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |

`disabled` can [follow a signal](/docs/components#components-values-that-change).
