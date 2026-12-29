# Forms

Build a form that checks its fields, saves once, and says what happened. Tesso draws the controls. `fusor_std` holds the values and runs the save.

```sh
fusor add forms
fusor add actions
npx tesso-ui add field input textarea button toast
```

## Hold the values

Give each text value a `TextField`, with a check if it needs one. A `Form` turns the fields into one command, and an `Action` sends it:

```rust
use fusor::prelude::*;
use fusor_std::actions::{Action, browser::action};
use fusor_std::forms::{Form, SubmissionStatus, TextField};

type ProfileForm = Form<(TextField<String>, TextField<String>), SaveProfile>;

pub struct ProfilePage {
    name: TextField<String>,
    bio: TextField<String>,
    form: ProfileForm,
    save: Action<SaveProfile, Profile, SaveError>,
    _announce: Effect,
}

// Where you create the page, with its `owner: OwnerHandle`:
let name = TextField::new(String::new()).validate(|value| {
    if value.trim().is_empty() {
        Err("Enter your name".into())
    } else {
        Ok(())
    }
});
let bio = TextField::new(String::new());
let form = Form::new(&owner, "profile", (name.clone(), bio.clone()), |(name, bio)| {
    SaveProfile { name, bio }
})?;
let save = action(&owner, send);
```

`SaveProfile`, `Profile`, and `SaveError` are your own types. A `TextField` holds any type that parses from text, so a number of seats can be a `TextField<u32>`.

`send` is your request. It takes the command and returns an `Outcome`:

```rust
async fn send(command: Rc<SaveProfile>, cancel: CancellationToken) -> Outcome<Profile, SaveError>
```

| Outcome | When to return it |
| --- | --- |
| `Accepted(value)` | The server saved it |
| `Rejected(error)` | The server refused it, for example because a name is taken |
| `Conflict(error)` | Someone else changed it first |
| `Unknown(error)` | The connection failed, so the save may or may not have happened |

## Bind the controls

Pass the `TextField` itself as the `value`, and end it with `.into()`. This works for Input, Textarea, and Select. Use its `message()` as the Field's `error`:

```rust
/// The field's error, once it should be visible.
fn message<T: 'static>(field: &TextField<T>) -> Derived<String> {
    let field = field.clone();
    derived(move || field.message())
}
```

```html
<form novalidate on:submit="{ event.prevent_default(); state.submit(); }">
  <Field label="Name" error="{{ message(&state.name).into() }}" required="{{ true }}">
    <Input value="{{ state.name.clone().into() }}"></Input>
  </Field>
  <Field label="Bio" error="{{ message(&state.bio).into() }}">
    <Textarea value="{{ state.bio.clone().into() }}"></Textarea>
  </Field>
  <p role="alert">{{ state.form.validation_message() }}</p>
  <Button type_name="submit" loading="{{ state.saving().into() }}">Save</Button>
</form>
```

The message stays empty until the user leaves the field or submits the form. While it has text, [Field](/docs/field) marks the control invalid and links the message to it. `novalidate` turns off the browser's own messages.

## Submit

`prepare()` checks every field and shows the messages. If all is well, `submit_with` sends the command. The first closure takes the saved values, and the second puts a server error on its field:

```rust
fn submit(&self) {
    let Ok(snapshot) = self.form.prepare() else {
        return;
    };
    let (name, bio, invalid_name) = (self.name.clone(), self.bio.clone(), self.name.clone());
    let _ = self.form.submit_with(
        &self.save,
        snapshot,
        move |ack, saved| {
            ack.field(&name, saved.name.clone());
            ack.field(&bio, saved.bio.clone());
        },
        move |errors, error| match error.field.as_deref() {
            Some("name") => errors.field(&invalid_name, &error.message),
            _ => errors.form(&error.message),
        },
    );
}

fn saving(&self) -> Derived<bool> {
    let save = self.save.clone();
    derived(move || save.pending())
}
```

If the user keeps typing during a save, their newer text stays.

A [Button](/docs/button) with `loading` ignores clicks, and Enter in a field does not submit either, so the form cannot be sent twice. Do not use `disabled` for this. A disabled button loses keyboard focus, and a loading one keeps it.

## Say what happened

Put one [Toaster](/docs/toast#toast-toaster) on the page and pass its `ToastQueue` to the form. Then watch the form's status:

```rust
fn announce(form: &ProfileForm, toasts: ToastQueue) -> Effect {
    let status = memo({
        let form = form.clone();
        move || form.status()
    });
    effect(move || match status.get() {
        SubmissionStatus::Accepted => {
            toasts.success("Profile saved", "");
        }
        SubmissionStatus::Rejected => {
            toasts.danger("Profile not saved", "Check the fields and try again.");
        }
        SubmissionStatus::Conflict
        | SubmissionStatus::Unknown
        | SubmissionStatus::PublicationFailed => {
            toasts.push("Could not confirm the save", "Reload the page before you try again.", "danger", Some(0));
        }
        _ => {}
    })
}
```

Keep the returned `Effect` in your state, as `_announce` above, or it stops. The `memo` makes each result show one toast. `Some(0)` keeps the last one open until someone closes it.

After a `Conflict` or `Unknown`, the form refuses to save again until you load the server's version and call `form.reconcile(&save)`. The [editor example](https://github.com/jorgefyi/tesso/tree/main/examples/editor) shows how.

A toast goes away, so keep the errors people must fix on their fields.

## Checkboxes and choices

Checkbox, Switch, Radio Group, and Combobox take a plain signal, not a `TextField`. Read it when the form builds the command:

```rust
let form = Form::new(&owner, "profile", (name.clone(), bio.clone()), {
    let (alerts, framework) = (alerts.clone(), framework.clone());
    move |(name, bio)| SaveProfile {
        name,
        bio,
        alerts: alerts.get_untracked(),
        framework: framework.get_untracked(),
    }
})?;
```

Checkbox, Switch, and Radio Group have their own label or legend, so leave `label` off the Field:

```html
<Field help="We send at most one a day.">
  <Switch checked="{{ state.alerts.clone() }}">Email alerts</Switch>
</Field>
<Field help="Express arrives the next day.">
  <RadioGroup legend="Shipping">
    <Radio name="shipping" value="standard" selected="{{ state.shipping.clone() }}">Standard</Radio>
    <Radio name="shipping" value="express" selected="{{ state.shipping.clone() }}">Express</Radio>
  </RadioGroup>
</Field>
<Field error="{{ state.terms_error().into() }}" required="{{ true }}">
  <Checkbox checked="{{ state.terms.clone() }}">Accept the terms</Checkbox>
</Field>
```

[Combobox](/docs/combobox) has no label of its own, so its Field needs one. Wrap `<ForEach>` in a `<div role="presentation">`:

```html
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

Fusor needs a native element around `<ForEach>`, and `role="presentation"` tells screen readers to skip it.

`prepare()` does not check these controls, so check them yourself. This error waits for the first submit:

```rust
fn terms_error(&self) -> Derived<String> {
    let (terms, attempted) = (self.terms.clone(), self.attempted.clone());
    derived(move || {
        if attempted.get() && !terms.get() {
            "Accept the terms to continue".into()
        } else {
            String::new()
        }
    })
}
```

In `submit`, set `attempted` to true first, and return after `prepare()` if `terms` is false.
