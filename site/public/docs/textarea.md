# Textarea

A multi-line text field. Typing writes to a signal your page owns.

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
| `disabled` | `bool` | `false` | Turns the control off |
| `invalid` | `bool` | `false` | Shows the error style and sets `aria-invalid` |
