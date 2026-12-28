# Textarea

A multi-line text field.

```
npx tesso-ui add textarea
```

```
<Label for_id="bio">Bio</Label>
<Textarea id="bio" value="{{ state.bio.clone().into() }}"></Textarea>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name |
| `placeholder` | `&'static str` | `""` | Shown while the field is empty |
| `rows` | `&'static str` | `"4"` | Visible lines. It does not grow with the text |
| `value` | `Text` | required | The text it edits, such as a signal. See below |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).

`value` takes a `Signal<String>` or a `TextField` from `fusor_std::forms`. End it with `.into()`. For a label and an error message, put the control in a [Field](/docs/field).
