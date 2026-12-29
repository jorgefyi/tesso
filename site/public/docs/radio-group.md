# Radio Group

A set of radios for one choice. Adding it copies RadioGroup and Radio.

```
npx tesso-ui add radio-group
```

```
<RadioGroup legend="Shipping">
  <Radio name="shipping" value="standard" selected="{{ state.shipping.clone() }}">Standard</Radio>
  <Radio name="shipping" value="express" selected="{{ state.shipping.clone() }}">Express</Radio>
</RadioGroup>
```

## RadioGroup inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `legend` | `&'static str` | required | Names the group |
| `orientation` | `&'static str` | `"vertical"` | `vertical` or `horizontal` |
| `disabled` | `Live<bool>` | `false.into()` | Turns off every radio inside |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Radio inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `name` | `&'static str` | required | Use the same name for the whole group |
| `value` | `&'static str` | required | Written to the signal when chosen |
| `selected` | `Signal<String>` | required | Share one signal across the group |
| `id` | `&'static str` | `""` | Sets the native `id` |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change). For help text and an error message, put the group in a [Field](/docs/field#field-controls-with-their-own-label).

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves into and out of the group |
| `Arrow keys` | Choose the next or previous radio |
