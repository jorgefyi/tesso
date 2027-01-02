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
| `loading` | `Live<bool>` | `false.into()` | Shows a spinner and ignores presses. The button keeps focus |
| `on_press` | `Rc<dyn Fn()>` | `no_press()` | Runs on click, Enter, and Space. Does nothing if left out |
| `label` | `&'static str` | `""` | For a button that shows only an icon. Names it for screen readers and makes it square |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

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

## Show that it is working

Set `loading` while the action runs. It takes a signal too:

```
<Button loading="{{ state.saving.clone().into() }}" on_press="{{ state.save.clone() }}">Save</Button>
```

A loading button ignores clicks and does not submit its form. Unlike `disabled`, it keeps keyboard focus, so people do not lose their place. It sets `aria-busy` and `aria-disabled` for screen readers.

## Variants

Use one `primary` button for the main action in a view, and `secondary` for the others. `quiet` has no outline until you point at it, which suits toolbars and table rows. `danger` is for actions that delete something.

## Icon buttons

Set `label` when the button has no text. It becomes the accessible name:

```
<Button variant="quiet" label="Close" on_press="{{ state.close.clone() }}">
  <span aria-hidden="true">×</span>
</Button>
```

## Notes

Fusor component tags cannot take `on:click`, so the page passes `on_press`.
