# Menu

A button that opens a list of actions. Adding it copies Menu and MenuItem.

```
npx tesso-ui add menu
```

```
<Menu label="Actions">
  <MenuItem on_press="{{ state.rename.clone() }}">Rename</MenuItem>
  <MenuItem variant="danger" on_press="{{ state.delete.clone() }}">Delete</MenuItem>
</Menu>
<Menu label="More actions" trigger="⋯" variant="quiet" align="end">
  <MenuItem on_press="{{ state.duplicate.clone() }}">Duplicate</MenuItem>
</Menu>
```

## Menu inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | The button's text, and the name of the menu |
| `live_label` | `Live<String>` | `String::new().into()` | Replaces `label` while it is not empty. Use it where each menu needs its own name, such as one in every row of a table |
| `trigger` | `&'static str` | `""` | Shows this on the button instead, such as `⋯`. Screen readers still read `label` |
| `variant` | `&'static str` | `"secondary"` | The button's look: `primary`, `secondary`, or `quiet` |
| `size` | `&'static str` | `"md"` | The button's size: `sm`, `md`, or `lg` |
| `align` | `&'static str` | `"start"` | Lines the list up with the `start` or `end` of the button |
| `disabled` | `Live<bool>` | `false.into()` | Turns the button off |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## MenuItem inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `on_press` | `Rc<dyn Fn()>` | required | Runs after the menu closes |
| `variant` | `&'static str` | `"default"` | `danger` for an action that deletes something |
| `disabled` | `Live<bool>` | `false.into()` | Turns the item off, and arrow keys skip it |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Keyboard

| Key | What it does |
| --- | --- |
| `Enter` / `Space` / `Arrow Down` | Opens the menu at the first item |
| `Arrow Up` | Opens the menu at the last item |
| `Arrow Up` / `Arrow Down` | Moves between items, and wraps at the ends |
| `Home` / `End` | Moves to the first or last item |
| A letter | Moves to the next item that starts with it |
| `Escape` | Closes the menu and returns to the button |
| `Tab` | Closes the menu and moves on |

## Notes

Put an icon before the text of a MenuItem if you like. An element with the class `tesso-icon` takes the muted text color.

Use a menu for actions. To choose a value, use [Select](/docs/select). To move between pages, use a list of [links](/docs/link).

The list is a native popover, so nothing on the page can cut it off. It follows the button with CSS anchor positioning. In a browser without that, the list opens in the middle of the window.

Adding it also adds [Button](/docs/button), for its styles.
