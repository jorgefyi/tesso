# Link

A styled anchor for navigation. Use [Button](/docs/button) for actions.

```
npx tesso-ui add link
```

```
<Link href="/docs/button">Button docs</Link>
<Link href="https://github.com/fusor-rs/fusor" external="{{ true }}">Fusor</Link>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `href` | `&'static str` | required | Where the link goes |
| `variant` | `&'static str` | `"default"` | `default` or `muted` |
| `external` | `bool` | `false` | Opens a new tab and tells screen readers so |
