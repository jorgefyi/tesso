# Input

A single-line text field.

```
npx tesso-ui add input
```

```
<Label for_id="email">Email</Label>
<Input id="email" type_name="email" value="{{ state.email.clone() }}"></Input>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name |
| `type_name` | `&'static str` | `"text"` | The native `type`, such as `email` |
| `placeholder` | `&'static str` | `""` | Shown while the field is empty |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `value` | `Signal<String>` | required | Holds the text |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).
