# Select

A native select for one choice. Options are its children.

```
npx tesso-ui add select
```

```
<Label for_id="plan">Plan</Label>
<Select id="plan" value="{{ state.plan.clone() }}">
  <option value="free">Free</option>
  <option value="pro">Pro</option>
  <option value="team">Team</option>
</Select>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `value` | `Signal<String>` | required | Holds the chosen option's value |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).

## Notes

Start the signal on one of the option values. For a placeholder, start it on `""` and add `<option value="">`.
