# Routing

Use Tesso with the Fusor router: links that do not reload the page, a current link in the navigation, and toasts that stay while the page changes.

```sh
fusor add router
npx tesso-ui add link toast dialog
```

## Link to a page

Set `router` on a [Link](/docs/link), and `current` on the one for the page the reader is on:

```html
<Link href="/projects" router="{{ true }}" current="{{ state.is_projects().into() }}">Projects</Link>
```

`router` adds `data-fusor-link`, so the router opens the page without a full load. `current` adds `aria-current="page"` and the current style.

For an address with a value in it, use `live_href`:

```html
<Link live_href="{{ state.project_href().into() }}" router="{{ true }}">Open project</Link>
```

```rust
fn project_href(&self) -> Derived<String> {
    let id = self.id.clone();
    derived(move || format!("/projects/{}", id.get()))
}
```

Here `id` is a `Signal<u32>`. If the value is text that may contain a slash or a space, pass it through `fusor_router::encode_segment` first.

## Link to another site

```html
<Link href="https://github.com/fusor-rs/fusor" external="{{ true }}">Fusor</Link>
```

`external` opens a new tab and tells screen readers so. It leaves out `data-fusor-link`, even if `router` is set, so the browser handles the link.

## Lay out the app

Only a component inside a `Route` can read the router's location. Put the navigation in a component of its own, under a route that matches every path:

```html
<App state="{{ App::new() }}">
  <div>
    <Router>
      <Route path="/*"><Shell></Shell></Route>
    </Router>
    <Toaster queue="{{ state.toasts.clone() }}"></Toaster>
    <Dialog open="{{ state.help_open.clone() }}" title="Help">
      <p>Write to us at any time.</p>
    </Dialog>
  </div>
</App>
```

`Shell` holds the links and a second `Router` for the pages. It stays on the page while they change:

```html
<template rust:component="Shell">
  <div>
    <nav aria-label="Main">
      <Link href="/projects" router="{{ true }}" current="{{ state.is_projects().into() }}">Projects</Link>
      <Link href="/profile" router="{{ true }}" current="{{ state.is_profile().into() }}">Profile</Link>
    </nav>
    <main>
      <Router>
        <Route path="/projects"><ProjectsPage></ProjectsPage></Route>
        <Route path="/projects/:id" let="params"><ProjectPage id="{{ params.id.clone() }}"></ProjectPage></Route>
        <Route path="/profile"><ProfilePage></ProfilePage></Route>
        <Route fallback><h1>Page not found</h1></Route>
      </Router>
    </main>
  </div>
</template>
```

`:id` names a part of the path, and `let="params"` gives it to the page as a `String`.

## Mark the current page

`Shell` gets the location from its owner:

```rust
use fusor::prelude::*;
use fusor_router::AppUrl;
use fusor_router::browser::declarative::Navigation;
use wasm_bindgen::JsValue;

#[derive(fusor::Inputs)]
pub struct ShellInputs {}

pub struct Shell {
    location: Derived<AppUrl>,
}

impl fusor::FromInputs for Shell {
    type Inputs = ShellInputs;
    type Error = JsValue;

    fn from_inputs(_: Self::Inputs, owner: OwnerHandle) -> Result<Self, JsValue> {
        let navigation = Navigation::from_owner(&owner)
            .ok_or_else(|| JsValue::from_str("Shell must be inside a Route"))?;
        Ok(Self { location: navigation.location() })
    }
}

impl Shell {
    fn is_projects(&self) -> Derived<bool> {
        let location = self.location.clone();
        derived(move || {
            let url = location.get();
            url.path() == "/projects" || url.path().starts_with("/projects/")
        })
    }
}
```

This also marks Projects on `/projects/7`. Write `is_profile` the same way.

## Keep toasts and dialogs open

The router removes a page when the reader leaves it, along with everything inside. Put [Toaster](/docs/toast#toast-toaster) and any [Dialog](/docs/dialog) the whole app uses outside `<Router>`, as above. A "Saved" toast then stays while the next page opens.

Pass clones of the `ToastQueue` and the dialog's signal down to the pages that need them. A dialog for one page can stay in that page.

## Serve the app under a path

If the app is not at the root of its domain, set `base-path` in `Cargo.toml`. It starts and ends with a slash:

```toml
[package.metadata.fusor]
base-path = "/shop/"
history-fallback = ["/projects", "/profile"]
```

`tesso init` and `tesso add` read `base-path` for the stylesheet links they write, such as `/shop/tokens.css`. If you change it later, update those links in `web/index.html`.

Write the base path in every `href`, but not in a `Route` or in what `url.path()` returns:

```html
<Link href="/shop/projects" router="{{ true }}">Projects</Link>
<Route path="/projects"><ProjectsPage></ProjectsPage></Route>
```

`history-fallback` lists the routes that `fusor dev` and `fusor preview` open directly, without the base path. Your host needs the same rule, so that reloading `/shop/projects/7` serves `index.html`.
