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
| `title` | `&'static str` | `""` | Names the dialog. Leave empty to hide it |
| `description` | `&'static str` | `""` | Text under the title. Leave empty to hide it |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can [follow a signal](/docs/components#components-values-that-change). Replaces `title` unless it is empty |
| `live_description` | `Live<String>` | `String::new().into()` | The same for `description` |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `dismissible` | `bool` | `true` | Pass `false` to keep it open on Escape and backdrop clicks |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

Children go in the body. `<template slot="footer">` fills the footer.

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves through the dialog only |
| `Escape` | Closes the top dialog, unless `dismissible` is `false` |

## Accessibility

The page behind is inert while the dialog is open. Focus returns to the control that opened it. Clicking the backdrop also closes it, unless `dismissible` is `false`. The close button always works.

Give every dialog a `title` or a `live_title`. Screen readers use it as the dialog's name.

Adding it also adds [Button](/docs/button), for the styles of its close button.
