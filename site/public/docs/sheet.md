# Sheet

A modal panel from the side of the window, for a longer form or the details of one item.

```
npx tesso-ui add sheet
```

```
<Sheet
  open="{{ state.invoice_open.clone() }}"
  title="Invoice 1042"
  description="Juniper Books, due 14 May."
>
  <p>The list stays in view behind the sheet.</p>
  <template slot="footer">
    <Button variant="primary" on_press="{{ state.mark_paid.clone() }}">Mark as paid</Button>
  </template>
</Sheet>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | `Signal<bool>` | required | Set to true to open it. Closing sets it to false |
| `title` | `&'static str` | `""` | Names the sheet. Leave empty to hide it |
| `description` | `&'static str` | `""` | Text under the title. Leave empty to hide it |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can [follow a signal](/docs/components#components-values-that-change). Replaces `title` unless it is empty |
| `live_description` | `Live<String>` | `String::new().into()` | The same for `description` |
| `side` | `&'static str` | `"end"` | `end`, `start`, or `bottom`. `end` is the right in English and the left in Arabic |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg`. The width, or the largest height with `side="bottom"` |
| `dismissible` | `bool` | `true` | Pass `false` to keep it open on Escape and backdrop clicks |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

Children go in the body. `<template slot="footer">` fills the footer, at the bottom of the panel.

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves through the sheet only |
| `Escape` | Closes the sheet, unless `dismissible` is `false` |

## Accessibility

The page behind is inert and does not scroll while the sheet is open. Focus returns to the control that opened it. The close button always works.

Give every sheet a `title` or a `live_title`. Screen readers use it as the sheet's name.

The sheet slides in a short way. It does not for people who ask for less motion.

## Notes

For a short question or a confirmation, use [Dialog](/docs/dialog). For a few controls next to a button, while the page stays in use, use [Popover](/docs/popover). For the navigation of the whole app, use [App Shell](/docs/app-shell), which has its own panel for small screens.

`side="bottom"` is meant for small screens, where the bottom is easy to reach.

A sheet is a [Dialog](/docs/dialog) in another place, so adding it also adds Dialog, and your changes to Dialog show here too.
