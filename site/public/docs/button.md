# Button

A button that runs a callback. Use [Link](/docs/link) to go to another page.

```
npx tesso-ui add button
```

```
<Button variant="primary" size="md" on_press="{{ state.save.clone() }}">Save</Button>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `variant` | `&'static str` | `"primary"` | `primary`, `secondary`, `quiet`, or `danger` |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `on_press` | `Rc<dyn Fn()>` | required | Runs on click, Enter, and Space |

## Notes

Fusor component tags cannot take `on:click`, so the page passes `on_press`. The danger button uses `--primary-foreground` for its text.
