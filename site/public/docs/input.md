# Input

A single-line text field. Typing writes to a signal your page owns.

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
| `disabled` | `bool` | `false` | Turns the control off |
| `invalid` | `bool` | `false` | Shows the error style and sets `aria-invalid` |
