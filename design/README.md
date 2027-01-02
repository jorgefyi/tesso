# Design prototypes

Three sample screens for the next look of Tesso, in plain HTML. Open [invoices.html](invoices.html), [settings.html](settings.html), or [sign-in.html](sign-in.html) in a browser. The bar at the bottom switches screen, theme, and brand color.

Nothing here ships. The package, the registry, and the site do not read this folder.

| File | What it holds |
| --- | --- |
| `tesso-next.css` | Draft component styles, under the class names Tesso uses today. The tokens come from `site/public/tokens.css` |
| `icons.css` | [Lucide](https://lucide.dev) icons as CSS masks, a trial of the Icon component |
| `prototype.css`, `prototype.js` | Layout and sample behavior for the three screens |
| `fonts/` | Instrument Sans, under the SIL Open Font License |

## The rules

- One brand color, for the main action and for whatever is current.
- The current tab, page, or row sits on a 2px brand line, the thread.
- Controls are 28, 36, or 44px tall with 6px corners. Containers have 10px corners.
- Borders separate things. Only what floats has a shadow: menus, dialogs, toasts.
- The woven pattern is for quiet places, such as sign-in and empty states.
