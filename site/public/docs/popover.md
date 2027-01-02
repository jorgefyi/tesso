# Popover

A button that opens a small panel with any content, such as filters or a short form.

```
npx tesso-ui add popover
```

```
<Popover label="Filters" open="{{ state.filters_open.clone() }}">
  <Field label="Customer">
    <Input value="{{ state.customer.clone().into() }}"></Input>
  </Field>
  <Checkbox checked="{{ state.overdue_only.clone() }}">Only overdue</Checkbox>
  <Button variant="primary" on_press="{{ state.apply.clone() }}">Apply</Button>
</Popover>
<Popover label="About these totals" trigger="?" variant="quiet" side="end" align="center">
  <p>Totals include tax and leave out drafts.</p>
</Popover>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | The button's text, and the name of the panel |
| `trigger` | `&'static str` | `""` | Shows this on the button instead, such as `?`. Screen readers still read `label` |
| `open` | `Signal<bool>` | `signal(false)` | Set it to open or close the panel from the app. It follows the panel too |
| `variant` | `&'static str` | `"secondary"` | The button's look: `primary`, `secondary`, or `quiet` |
| `size` | `&'static str` | `"md"` | The button's size: `sm`, `md`, or `lg` |
| `side` | `&'static str` | `"bottom"` | Where the panel opens: `bottom`, `top`, `start`, or `end` |
| `align` | `&'static str` | `"start"` | Lines the panel up with the `start`, `center`, or `end` of the button |
| `disabled` | `Live<bool>` | `false.into()` | Turns the button off |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

Children go in the panel.

## Keyboard

| Key | What it does |
| --- | --- |
| `Enter` / `Space` | Opens the panel and moves to its first control, or closes it |
| `Tab` | Moves through the panel, then on to the rest of the page |
| `Escape` | Closes the panel and returns to the button |

## Accessibility

Opened with a pointer, focus stays on the button, so a phone does not show its keyboard. Opened from the keyboard or by the app, focus goes to the first control in the panel. If the panel has no control, focus does not move. To choose the control yourself, give it `autofocus`.

A press outside closes the panel. Focus returns to the button, unless the press was on another control.

## Notes

The page stays in use while a popover is open. To make people answer first, use [Dialog](/docs/dialog). For a longer form or the details of one row, use [Sheet](/docs/sheet). For a list of actions, use [Menu](/docs/menu). For a few words about a control, use [Tooltip](/docs/tooltip).

The panel is a native popover, so nothing on the page can cut it off. It follows the button with CSS anchor positioning, and moves to another side when there is no room. In a browser without that, it opens in the middle of the window.

Adding it also adds [Button](/docs/button), for its styles.
