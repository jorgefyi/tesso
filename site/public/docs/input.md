# Input

A single-line text field.

```
npx tesso-ui add input
```

```
<Label for_id="email">Email</Label>
<Input id="email" type_name="email" value="{{ state.email.clone().into() }}"></Input>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name |
| `type_name` | `&'static str` | `"text"` | The native `type`, such as `email` |
| `input_mode` | `&'static str` | `""` | The native `inputmode`, such as `numeric` |
| `autocomplete` | `&'static str` | `""` | The native `autocomplete`, such as `email` or `current-password`. Password managers use it |
| `placeholder` | `&'static str` | `""` | Shown while the field is empty |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `value` | `Text` | required | The text it edits, such as a signal. See below |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).

`value` takes a `Signal<String>`, a number signal such as `Signal<u32>`, or a `TextField` from `fusor_std::forms`. End it with `.into()`. For a label and an error message, put the control in a [Field](/docs/field).
