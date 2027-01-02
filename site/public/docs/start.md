# Start

Tesso copies component source and a CSS token file into your [Fusor](https://github.com/fusor-rs/fusor) app. After that, both are yours to edit.

You need an existing Fusor app on 0.1.7 or newer, and Node 20 or newer. Node only runs the CLI. Your app does not need it.

## Set up the project

Run this in the app root, next to `Cargo.toml`:

```
npx tesso-ui init
```

`init` writes `public/tokens.css` and `tesso.config.json`, links the tokens in `web/index.html`, and tells Fusor to publish `public/`. If your `Cargo.toml` has `assets = "public"`, change it to the map that Fusor 0.1.7 requires:

```
[package.metadata.fusor]
assets = { "/" = "public" }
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

Some components, such as Input and Dialog, add a dependency to `Cargo.toml`. When `add` says so, run `fusor install` before you build again.

## Keep your own styles in a layer

Component styles are in `@layer components`, so any rule outside a layer wins over them. A rule for a bare element, such as `button` or `p`, then changes the components too. Put those rules in the `base` layer:

```
@layer base {
  button {
    padding: 0.5rem 1rem;
  }
}
```

`add` does this for the button rule that `fusor new` writes, and tells you about any others. [doctor](/docs/cli#cli-doctor) finds them later.

## Use the page colors and font

Components read the color tokens on their own, and take the font of the page. Your page needs to ask for both:

```
body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--type-family);
}
```

## Add dark mode

Dark values apply when `<html>` has the `dark` class. [Theme Toggle](/docs/theme-toggle) lets people switch, and saves their choice. Adding it also puts this script in your `<head>`, which applies the saved choice, or the system setting, before the first paint:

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

Without a toggle, add the script yourself, before the stylesheets.

## Pin the version

`npx` runs the newest Tesso. To keep everyone on your team, and CI, on one version, install it and commit `package-lock.json`:

```
npm install --save-dev tesso-ui
```
