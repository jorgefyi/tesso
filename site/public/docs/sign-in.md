# Sign In

A whole sign-in page. Adding it copies the page and the components it uses: Alert, Button, Checkbox, Field, Input, and Link.

```
npx tesso-ui add sign-in
```

```
<SignIn on_submit="{{ state.sign_in.clone() }}" pending="{{ state.signing_in.clone().into() }}" error="{{ state.sign_in_error.clone().into() }}">
  <template slot="brand">Acme</template>
</SignIn>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `on_submit` | `Rc<dyn Fn(Credentials)>` | `no_submit()` | Runs when both fields are filled in |
| `pending` | `Live<bool>` | `false.into()` | Set it while you wait for the server. The button shows a spinner and the form cannot be sent twice |
| `error` | `Live<String>` | `String::new().into()` | What went wrong, above the fields |
| `forgot_href` | `&'static str` | `"/forgot-password"` | Where "Forgot your password?" goes |
| `sign_up_href` | `&'static str` | `"/sign-up"` | Where "Create an account" goes |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Connect it to your server

The page does not send anything itself. `on_submit` gets the `Credentials`, and your app makes the request:

```
use crate::sign_in::{Credentials, SignIn};

let sign_in: Rc<dyn Fn(Credentials)> = {
    let (pending, error) = (signing_in.clone(), sign_in_error.clone());
    Rc::new(move |credentials| {
        pending.set(true);
        error.set(String::new());
        let (pending, error) = (pending.clone(), error.clone());
        wasm_bindgen_futures::spawn_local(async move {
            if let Err(message) = api::sign_in(&credentials).await {
                error.set(message);
                pending.set(false);
            }
        });
    })
};
```

`api::sign_in` is your own function. Send the password over HTTPS only, and do not say which of the two was wrong.

## Make it yours

The words, the links, and the order of the fields are in `web/components/screens/sign_in.html`. The checks are in `src/sign_in.rs`.

On a wide screen, a pattern in your `--primary` color fills the other half. Put a picture there, or delete `tesso-sign-in-art` from the template and the page has one column.

## Notes

It marks nothing wrong until someone tries to sign in. Then it puts the focus on the first field that needs care.
