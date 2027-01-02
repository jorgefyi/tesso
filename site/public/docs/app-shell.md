# App Shell

The frame of an app: a sidebar with the navigation, and the page beside it. Adding it copies AppShell, NavLink, and NavGroup.

```
npx tesso-ui add app-shell
```

```
<AppShell>
  <template slot="brand">Selvedge</template>
  <template slot="nav">
    <NavLink href="/invoices" current="{{ state.is_invoices().into() }}">
      <template slot="icon"><span class="icon-invoices"></span></template>
      Invoices
    </NavLink>
    <NavGroup label="Account">
      <NavLink href="/settings" current="{{ state.is_settings().into() }}">Settings</NavLink>
    </NavGroup>
  </template>
  <template slot="footer">Ines Moreau</template>
  <h1>Invoices</h1>
</AppShell>
```

## AppShell inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | `"Main"` | Names the navigation for screen readers |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## NavLink inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `href` | `&'static str` | `""` | A fixed address |
| `live_href` | `Live<String>` | `String::new().into()` | An address that can [follow a signal](/docs/components#components-values-that-change). Replaces `href` unless it is empty |
| `router` | `bool` | `false` | Lets the Fusor router open the page without a full load |
| `current` | `Live<bool>` | `false.into()` | Marks the page the reader is on |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## NavGroup inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | The heading over the links, and the name of the group |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

| Slot | What goes in it |
| --- | --- |
| `brand` | The name or logo of the app. On small screens it is in the top bar |
| `nav` | NavLinks and NavGroups |
| `footer` | The bottom of the sidebar, such as who is signed in |
| children | The page |

NavLink has an `icon` slot. Screen readers skip it, so the link still needs text.

## With the router

Set `router` on each NavLink, and put the AppShell in the `Shell` component from [Routing](/docs/routing#routing-lay-out-the-app), in place of its `nav` and `main`:

```html
<template rust:component="Shell">
  <div>
    <AppShell>
      <template slot="nav">
        <NavLink href="/projects" router="{{ true }}" current="{{ state.is_projects().into() }}">Projects</NavLink>
        <NavLink href="/profile" router="{{ true }}" current="{{ state.is_profile().into() }}">Profile</NavLink>
      </template>
      <Router>
        <Route path="/projects"><ProjectsPage></ProjectsPage></Route>
        <Route path="/profile"><ProfilePage></ProfilePage></Route>
      </Router>
    </AppShell>
  </div>
</template>
```

`is_projects` is the same as in [Mark the current page](/docs/routing#routing-mark-the-current-page).

## Small screens

When the shell is narrower than `48rem`, the sidebar becomes a top bar with a menu button. The button opens the navigation as a modal panel. The panel closes when someone follows a link, presses Escape, or presses outside.

The width that counts is the shell's own, not the window's. To show a shell inside a box, give `class` a rule that sets `--shell-height`, `height`, and `overflow: auto`.

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Reaches "Skip to content" first, then the sidebar, then the page |
| `Enter` on "Skip to content" | Moves past the navigation to the page |
| `Escape` | Closes the menu on small screens and returns to its button |

## Accessibility

The shell has the page's `main` element, so do not add another one. Each page needs its own `h1`.

Set `current` on one link at a time. It gets `aria-current="page"` and a line in `--primary`.

## Notes

The shell fills the window, so set `margin: 0` on `body`. Tailwind already does.

Use one App Shell for the whole app. To switch between views inside one page, use [Tabs](/docs/tabs). For a panel with details or a form, use [Sheet](/docs/sheet).

Put [Toaster](/docs/toast#toast-toaster) and app-wide dialogs outside the shell. A `position: fixed` element inside it is placed against the shell in some browsers.

Adding it also adds [Button](/docs/button), for the styles of the menu button.
