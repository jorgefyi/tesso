# Progress

A native progress bar.

```
npx tesso-ui add progress
```

```
<Progress value="{{ state.upload.clone() }}" label="Upload"></Progress>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `Signal<f64>` | required | The amount done, from 0 to `max` |
| `max` | `f64` | `100.0` | The amount that counts as complete |
| `label` | `&'static str` | `"Progress"` | The name screen readers announce |
| `indeterminate` | `bool` | `false` | Shows activity with no known amount |
| `class` | `&'static str` | `""` | Extra classes added to the root element |
