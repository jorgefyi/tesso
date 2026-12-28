# Start

Tesso copies component source and a CSS token file into your [Fusor](https://github.com/fusor-rs/fusor) app. After that, both are yours to edit.

You need an existing Fusor app on 0.1.7 or newer, and Node 20 or newer. Node only runs the CLI. Your built app does not use it.

## Set up the project

Run this in the app root, next to `Cargo.toml`:

```
npm install --save-dev tesso-ui
npx tesso-ui init
```

`init` writes `public/tokens.css` and `tesso.config.json`, and tells Fusor to publish `public/`. If your `Cargo.toml` has `assets = "public"`, change it to the map that Fusor 0.1.7 requires:

```
[package.metadata.fusor]
assets = { "/" = "public" }
```

## Link the tokens

`init` does not edit your HTML. Add the token file to `<head>` in `web/index.html`, before other styles:

```
<link rel="stylesheet" href="/tokens.css" />
```

## Add a button

```
npx tesso-ui add button
```

This copies `web/components/button.html` and `src/button.rs`, puts the styles in `public/tesso.css`, links that stylesheet, and imports `Button` in `src/app.rs`.

A component takes a callback instead of `on:click`. Create one in `src/app.rs`:

```
use std::rc::Rc;

use fusor::prelude::*;
use crate::button::Button;

struct App {
    count: Signal<i32>,
    increment: Rc<dyn Fn()>,
}

impl App {
    fn new() -> Self {
        let count = signal(0);
        let increment = {
            let count = count.clone();
            Rc::new(move || count.update(|n| *n += 1)) as Rc<dyn Fn()>
        };
        Self { count, increment }
    }
}

fusor::template!("web/index.html");
```

Then use it in `web/index.html`. Component tags need a closing tag and sit inside a native element:

```
<App state="{{ App::new() }}">
  <main>
    <p>{{ state.count.get() }}</p>
    <Button on_press="{{ state.increment.clone() }}">Add one</Button>
  </main>
</App>
```

Run `fusor dev` and press the button.

## Use the page colors

Components read the tokens on their own. Your page needs to ask for them:

```
body {
  background: var(--background);
  color: var(--foreground);
}
```

## Add dark mode

Dark values apply when `<html>` has the `dark` class. Put this script in `<head>`, before the stylesheets. It applies the saved choice, or the system setting, before the first paint:

```
<script>
  (function () {
    try {
      var stored = localStorage.getItem("theme");
      var dark =
        stored === "dark" ||
        (stored !== "light" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      if (dark) document.documentElement.classList.add("dark");
    } catch (e) {}
  })();
</script>
```

[Theme Toggle](/docs/theme-toggle) lets people switch, and saves their choice.

## Next

- [Components](/docs/components) lists everything you can add.
- [Tokens](/docs/tokens) shows what each variable controls.
- [CLI](/docs/cli) covers updates, flags, and configuration.
- [Tailwind](/docs/tailwind) explains the optional bridge.
