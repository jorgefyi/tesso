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
| `type_name` | `&'static str` | `"button"` | The native `type`: `button`, `submit`, or `reset` |
| `disabled` | `Live<bool>` | `false.into()` | Turns the button off. It can [follow a signal](/docs/components#components-values-that-change) |
| `on_press` | `Rc<dyn Fn()>` | `no_press()` | Runs on click, Enter, and Space. Does nothing if left out |

## Submit a form

Set `type_name="submit"` and handle the form's own `submit` event. Pressing Enter in a field then submits too:

```
<form on:submit="{ event.prevent_default(); state.save(); }">
  <Label for_id="name">Name</Label>
  <Input id="name" value="{{ state.name.clone().into() }}"></Input>
  <Button type_name="submit" disabled="{{ state.saving.clone().into() }}">Save</Button>
</form>
```

While the button is disabled, Enter does not submit.

## Notes

Fusor component tags cannot take `on:click`, so the page passes `on_press`. The danger button uses `--primary-foreground` for its text.
