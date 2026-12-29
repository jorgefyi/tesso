# Tooltip

A short description of one control, shown on hover and keyboard focus.

```
npx tesso-ui add tooltip
```

```
<Tooltip text="Saves a draft. Nothing is published yet.">
  <Button on_press="{{ state.save.clone() }}">Save</Button>
</Tooltip>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `text` | `&'static str` | required | The description |
| `side` | `&'static str` | `"top"` | `top`, `bottom`, `left`, or `right`. It flips when there is no room |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Notes

Touch screens have no hover, so a tooltip does not show there. Put anything people must read on the page, or in a [Field's](/docs/field) `help`.

Wrap one control that can take focus. The text describes it for screen readers, but does not name it, so a button that shows only an icon still needs its own name.

It shows after a short rest of the pointer, or at once on keyboard focus. It stays while the pointer is on it, and `Escape` hides it.

The text is a native popover, so nothing on the page can cut it off. It follows the control with CSS anchor positioning. In a browser without that, it shows at the bottom of the window.
