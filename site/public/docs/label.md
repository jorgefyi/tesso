# Label

Names a form control. Clicking it focuses the control.

```
npx tesso-ui add label
```

```
<Label for_id="email" required="{{ true }}">Email</Label>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `for_id` | `&'static str` | required | The `id` of the control |
| `required` | `bool` | `false` | Shows a marker. It does not make the field required |
| `class` | `&'static str` | `""` | Extra classes added to the root element |
