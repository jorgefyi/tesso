# Textarea

A multi-line text field.

```
npx tesso-ui add textarea
```

```
<Label for_id="bio">Bio</Label>
<Textarea id="bio" value="{{ state.bio.clone() }}"></Textarea>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name |
| `placeholder` | `&'static str` | `""` | Shown while the field is empty |
| `rows` | `&'static str` | `"4"` | Visible lines. It does not grow with the text |
| `value` | `Signal<String>` | required | Holds the text |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).
