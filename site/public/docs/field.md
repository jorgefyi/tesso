# Field

A label, help text, and an error message for one form control.

```
npx tesso-ui add field input
```

```
<Field label="Email" help="We only use it to sign you in." error="{{ state.email_error().into() }}" required="{{ true }}">
  <Input type_name="email" value="{{ state.email.clone().into() }}"></Input>
</Field>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | `""` | Names the control. Input, Textarea, and Select need it |
| `help` | `&'static str` | `""` | Text under the control. It stays the same while the page is open |
| `error` | `Live<String>` | `String::new().into()` | The message. While it has text, the control looks invalid |
| `required` | `bool` | `false` | Shows a marker and sets `aria-required`. It does not check the value |
| `id` | `&'static str` | `""` | The control's `id`. Left empty, Field makes a unique one |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

Field links the label, the help text, and the message to the control, so leave `id` off the control and don't add a Label. Put one control in each Field. A second one would get the same `id`.

## Controls with their own label

Checkbox, Switch, and Radio Group already have a label or a legend. Leave `label` off the Field:

```
<Field help="You can read them later." error="{{ state.tos_error().into() }}" required="{{ true }}">
  <Checkbox checked="{{ state.tos.clone() }}">Accept the terms</Checkbox>
</Field>
```

With `required`, the marker goes next to the control's own label.

## Show an error

`error` can [follow a signal](/docs/components#components-values-that-change). Return a `Derived<String>` that is empty when the value is fine:

```
fn email_error(&self) -> Derived<String> {
    let email = self.email.clone();
    derived(move || {
        let email = email.get();
        if email.is_empty() || email.contains('@') {
            String::new()
        } else {
            "Include an @ in the address".into()
        }
    })
}
```

With `fusor_std::forms`, give the control the `TextField` itself, and use its `message()` as the error. The message stays empty until the user leaves the field or submits the form. [Forms](/docs/forms) builds a whole form this way, with a save and its messages.
