# Dialog

A modal dialog on the native `<dialog>` element.

```
npx tesso-ui add dialog
```

```
<Dialog
  open="{{ state.dialog_open.clone() }}"
  title="Reset the counter?"
  description="This sets the count back to zero."
>
  <template slot="footer">
    <Button variant="danger" on_press="{{ state.reset.clone() }}">Reset</Button>
  </template>
</Dialog>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | `Signal<bool>` | required | Set to true to open it. Closing sets it to false |
| `title` | `&'static str` | required | Names the dialog. Pass `""` to hide it |
| `description` | `&'static str` | required | Pass `""` to hide it |

## Slots

Children go in the body. `<template slot="footer">` fills the footer.

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves through the dialog only |
| `Escape` | Closes the top dialog |

## Accessibility

The page behind is inert while the dialog is open. Focus returns to the control that opened it. Clicking the backdrop also closes it.

Adding it also adds [Button](/docs/button), for the styles of its close button.
