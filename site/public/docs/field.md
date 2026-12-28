# Field

A label and an error message for one Input, Textarea, or Select.

```
npx tesso-ui add field input
```

```
<Field label="Email" error="{{ state.email_error().into() }}" required="{{ true }}">
  <Input type_name="email" value="{{ state.email.clone().into() }}"></Input>
</Field>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | Names the control |
| `error` | `Live<String>` | `String::new().into()` | The message. While it has text, the control looks invalid |
| `required` | `bool` | `false` | Shows a marker and sets `aria-required`. It does not check the value |
| `id` | `&'static str` | `""` | The control's `id`. Left empty, Field makes a unique one |

Field links the label and the message to the control, so leave `id` off the control and don't add a Label. Put one control in each Field.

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

With `fusor_std::forms`, give the control the `TextField` itself, and use its `message()` as the error. The message stays empty until the user leaves the field or submits the form. The [editor example](https://github.com/jorgefyi/tesso/tree/main/examples/editor) does this for a whole form.
