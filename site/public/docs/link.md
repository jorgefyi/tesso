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
| `href` | `&'static str` | `""` | Where the link goes |
| `live_href` | `Live<String>` | `String::new().into()` | An address that can [follow a signal](/docs/components#components-values-that-change). Replaces `href` unless it is empty |
| `variant` | `&'static str` | `"default"` | `default` or `muted` |
| `external` | `bool` | `false` | Opens a new tab and tells screen readers so |
| `router` | `bool` | `false` | Lets the Fusor router open the page without a full load. It sets `data-fusor-link`, and `external` links ignore it |
| `current` | `Live<bool>` | `false.into()` | Marks the link to the page the reader is on, with `aria-current="page"` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

To use it with the Fusor router, and to mark the current page, see [Routing](/docs/routing).
