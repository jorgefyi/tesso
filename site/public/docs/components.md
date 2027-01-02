# Components

Each component is copied into your app as an HTML file, a Rust file, and a block of CSS. Where the browser already has the element, such as `<dialog>`, `<select>`, or `<progress>`, Tesso styles it instead of rebuilding it.

```
npx tesso-ui add button input dialog
```

## Values that change

Fusor reads a component's inputs once, when it creates the component. A `Live<bool>` input can still change later. Pass it a signal, and end with `.into()`:

```
<Button disabled="{{ state.saving.clone().into() }}" on_press="{{ state.save.clone() }}">Save</Button>
```

A fixed value works too: `disabled="{{ true.into() }}"`. So does a `Memo` or `Derived`, for a value worked out from other signals.

`disabled` and `invalid` are `Live<bool>` on Button and every form control. An input typed as a plain `bool`, such as a tab's `disabled`, keeps the value it started with.

For text and looks that change, some components have a second input that starts with `live_`. Card, Alert, Dialog, and Toast have `live_title`, and Alert and Badge have `live_variant`. It replaces the fixed input unless it is empty.

## Actions

| Component | What it is |
| --- | --- |
| [Button](/docs/button) | A button that runs a callback |
| [Menu](/docs/menu) | A button that opens a list of actions |
| [Link](/docs/link) | A styled anchor for navigation |
| [Theme Toggle](/docs/theme-toggle) | An icon button that switches between light and dark |

## Forms

| Component | What it is |
| --- | --- |
| [Field](/docs/field) | A label, help text, and an error message for one control |
| [Input](/docs/input) | A single-line text field |
| [Textarea](/docs/textarea) | A multi-line text field |
| [Select](/docs/select) | A native select for one choice |
| [Combobox](/docs/combobox) | A text field that filters a list of options |
| [Checkbox](/docs/checkbox) | A checkbox with a label, for values submitted with a form |
| [Radio Group](/docs/radio-group) | A set of radios for one choice |
| [Switch](/docs/switch) | An on/off control for settings that apply right away |
| [Label](/docs/label) | Names a form control |

## Feedback

| Component | What it is |
| --- | --- |
| [Alert](/docs/alert) | An inline message that stays on the page |
| [Toast](/docs/toast) | A short message in the corner that goes away on its own |
| [Tooltip](/docs/tooltip) | A short description on hover and keyboard focus |
| [Progress](/docs/progress) | A native progress bar |
| [Spinner](/docs/spinner) | A loading indicator for short waits |
| [Skeleton](/docs/skeleton) | A placeholder in the shape of content that is still loading |
| [Empty State](/docs/empty-state) | What to show where there is nothing yet |

## Structure

| Component | What it is |
| --- | --- |
| [Card](/docs/card) | A surface with a title, a body, and a footer |
| [Dialog](/docs/dialog) | A modal dialog on the native `<dialog>` element |
| [Tabs](/docs/tabs) | Switches between panels in the same place |
| [Table](/docs/table) | Rows and columns, with headers people can sort by |
| [Accordion](/docs/accordion) | A list of titles that open to show more |
| [Pagination](/docs/pagination) | Moves through the pages of a list |
| [Separator](/docs/separator) | A line between groups of content |
| [Badge](/docs/badge) | A small status label |
| [Avatar](/docs/avatar) | A picture of a person or a team, or their initials |
| [Icon](/docs/icon) | An icon in the color of the text around it |

## Layout

| Component | What it is |
| --- | --- |
| [App Shell](/docs/app-shell) | The frame of an app, with a sidebar and the page |
| [Sheet](/docs/sheet) | A modal panel from the side of the window |
| [Popover](/docs/popover) | A button that opens a small panel with any content |

## Screens

Whole pages made of these components. `add` copies the page and every component it uses, and the page is yours to change.

| Screen | What it is |
| --- | --- |
| [Sign In](/docs/sign-in) | An email, a password, and what your server says about them |
| [Data Table](/docs/data-table) | A list people can search, filter, sort, select, and page through |
| [Settings](/docs/settings) | A profile and preferences, with a bar that saves or discards changes |
