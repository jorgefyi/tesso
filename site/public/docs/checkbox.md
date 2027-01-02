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
| `indeterminate` | `Live<bool>` | `false.into()` | Shows a dash instead of the check, whatever `checked` is |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change). For help text and an error message, put the control in a [Field](/docs/field#field-controls-with-their-own-label).

## Select all

For a box that stands for several others, set `indeterminate` while only some of them are checked:

```
<Checkbox checked="{{ state.all.clone() }}" indeterminate="{{ state.some_checked().into() }}">All files</Checkbox>
```

The dash is only how it looks. The signal in `checked` still decides what a press does and what the form sends.
