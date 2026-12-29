# Combobox

A text field that filters a list of options. Use [Select](/docs/select) for a short, fixed list. Adding it copies Combobox and ComboboxOption.

```
npx tesso-ui add combobox
```

```
<Field label="Framework">
  <Combobox value="{{ state.framework.clone() }}" placeholder="Search frameworks...">
    <div role="presentation">
      <ForEach items="{{ state.frameworks() }}" key="{{ |item| item.0 }}" item="item">
        <ComboboxOption value="{{ item.get().0.into() }}" label="{{ item.get().1.into() }}">{{ item.get().1 }}</ComboboxOption>
      </ForEach>
    </div>
  </Combobox>
</Field>
```

## Options from a list

Here `frameworks()` returns pairs of a value and a label:

```
fn frameworks(&self) -> Vec<(&'static str, &'static str)> {
    vec![("fusor", "Fusor"), ("leptos", "Leptos"), ("yew", "Yew")]
}
```

Fusor needs a native HTML element around `<ForEach>`, so it cannot go directly inside `<Combobox>`. Wrap it in a `<div>`. `role="presentation"` tells screen readers to skip that element, so the options still belong to the list.

Options you write by hand need no wrapper.

## Combobox inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `Signal<String>` | required | The `value` of the chosen option |
| `query` | `Signal<String>` | `signal(String::new())` | The text in the field. Pass your own signal to load options while people type |
| `placeholder` | `&'static str` | `""` | Shown while the field is empty |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg` |
| `disabled` | `Live<bool>` | `false.into()` | Turns the control off |
| `invalid` | `Live<bool>` | `false.into()` | Shows the error style and sets `aria-invalid` |
| `id` | `&'static str` | `""` | Match this with the label's `for_id` |
| `name` | `&'static str` | `""` | Form field name. The form submits `value`, not the text |
| `clearable` | `bool` | `false` | Shows a Clear button while something is chosen |
| `empty_text` | `&'static str` | `"No matches"` | Shown when no option matches |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## ComboboxOption inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `Live<String>` | required | Written to the signal when chosen |
| `label` | `Live<String>` | `String::new().into()` | The text the field shows and filters by. Left empty, that is `value` |
| `disabled` | `Live<bool>` | `false.into()` | Turns the option off, and arrow keys skip it |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

The children are what the list shows. `disabled` and `invalid` can [follow a signal](/docs/components#components-values-that-change).

## Keyboard

| Key | What it does |
| --- | --- |
| `Arrow Down` / `Arrow Up` | Opens the list and moves between options, wrapping at the ends |
| `Enter` | Chooses the highlighted option |
| `Escape` | Closes the list and puts the chosen label back |
| `Tab` | Closes the list and moves on |
| `Home` / `End` | Moves the caret in the text, not the highlight |

## Notes

Put it in a [Field](/docs/field) for a label, help text, and an error message. Field links them to the text field, so leave `id` off. Without a Field, use a [Label](/docs/label) and match its `for_id` with `id`.

Set `clearable` when the field is optional: `<Combobox value="{{ state.reviewer.clone() }}" clearable="{{ true }}">`. The Clear button sets `value` to an empty string and puts focus in the text field.

Typing only filters. The value changes when someone chooses an option, and leaving without choosing puts the old label back.

When the list is empty, screen readers announce `empty_text` after a short pause in typing.

The list is a native popover, so nothing on the page can cut it off. It follows the field with CSS anchor positioning. In a browser without that, the list opens in the middle of the window.
