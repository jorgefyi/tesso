# Progress

Native `<progress>` bar. The page owns a `Signal<f64>` and passes it as `value`; it is clamped to `0..=max`. `max` defaults to `100` (pass `max="{{ 1.0 }}"` for fractions). Set `indeterminate="{{ true }}"` to drop the value attribute, which the browser reports as busy with no known amount; the sliding fill holds still when `prefers-reduced-motion: reduce`. `label` is the accessible name (default `Progress`).

```
<Progress value="{{ state.upload.clone() }}" label="Upload"></Progress>
```
