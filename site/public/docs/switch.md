# Switch

An on/off control for settings that apply right away. Use [Checkbox](/docs/checkbox) for form values.

```
npx tesso-ui add switch
```

```
<Switch checked="{{ state.alerts.clone() }}">Email alerts</Switch>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Sets the native `id` |
| `checked` | `Signal<bool>` | required | Holds the state |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change). For help text and an error message, put the control in a [Field](/docs/field#field-controls-with-their-own-label).
