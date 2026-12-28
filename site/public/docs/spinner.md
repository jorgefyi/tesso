# Spinner

A loading indicator for short waits.

```
npx tesso-ui add spinner
```

```
<Spinner size="md" label="Loading"></Spinner>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `label` | `&'static str` | `"Loading"` | Read by screen readers, not shown |
| `class` | `&'static str` | `""` | Extra classes added to the root element |
