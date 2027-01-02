# Settings

A whole settings page: a profile, language and dates, emails, and a way to delete the account. A bar with Save and Discard shows when something changed.

```
npx tesso-ui add settings
```

```
<Settings
  saved="{{ state.profile.clone().into() }}"
  on_save="{{ state.save_profile.clone() }}"
  pending="{{ state.saving.clone().into() }}"
  error="{{ state.save_error.clone().into() }}"
  on_delete="{{ state.delete_account.clone() }}"
></Settings>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `saved` | `Live<Profile>` | required | The settings as they are on your server |
| `on_save` | `Rc<dyn Fn(Profile)>` | required | Runs with the new settings when they are valid |
| `pending` | `Live<bool>` | `false.into()` | Set it while you wait for the server. The button shows a spinner and the form cannot be sent twice |
| `error` | `Live<String>` | `String::new().into()` | What went wrong, above the buttons |
| `on_delete` | `Rc<dyn Fn()>` | required | Runs after people confirm that they want to delete the account |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Connect it to your server

People edit a draft, and `saved` stays as it was until you change it. Set it when your server has the new settings, and the bar goes away:

```
use crate::settings::{Profile, Settings};

let save_profile: Rc<dyn Fn(Profile)> = {
    let (profile, saving, save_error) = (profile.clone(), saving.clone(), save_error.clone());
    Rc::new(move |new| {
        saving.set(true);
        save_error.set(String::new());
        let (profile, saving, save_error) = (profile.clone(), saving.clone(), save_error.clone());
        wasm_bindgen_futures::spawn_local(async move {
            match api::save_profile(&new).await {
                Ok(()) => profile.set(new),
                Err(message) => save_error.set(message),
            }
            saving.set(false);
        });
    })
};
```

`api::save_profile` is your own function. You can set `saved` late, when the settings arrive. It fills the form, but does not replace what someone typed.

## Make it yours

To add a setting, put it in `Profile` and `Draft` in `src/settings.rs`, and give it a control in `web/components/screens/settings.html`. The languages and time zones are in the same template.

## Notes

It marks nothing wrong until someone tries to save. Then it puts the focus on the first field that needs care.

It goes well inside an [App Shell](/docs/app-shell).
