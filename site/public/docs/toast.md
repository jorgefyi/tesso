# Toast

A short message in the corner that goes away on its own. Use [Alert](/docs/alert) for one that stays. Adding it copies Toast, for one message, and Toaster, for several at once.

```
npx tesso-ui add toast
```

```
<Toast open="{{ state.saved.clone() }}" title="Saved" variant="success">
  <p>Your settings were updated.</p>
</Toast>
<Toaster queue="{{ state.toasts.clone() }}" position="top-end"></Toaster>
```

## Toast inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | `Signal<bool>` | required | Set to true to show it. Closing sets it to false |
| `title` | `&'static str` | `""` | Leave empty to hide the title |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can [follow a signal](/docs/components#components-values-that-change). Replaces `title` unless it is empty |
| `variant` | `&'static str` | `"info"` | `info`, `success`, `warning`, or `danger` |
| `duration_ms` | `i32` | `5000` | Milliseconds before it closes. `0` keeps it open |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Toaster

Toaster stacks any number of toasts in one corner. Make one `ToastQueue`, keep it in your state, and put one `<Toaster>` on the page. Clones share the same queue, so you can pass it to any code that has something to say:

```
use crate::toaster::{ToastQueue, Toaster};

// In your state: toasts: ToastQueue::new()
fn save(&self) {
    self.toasts.success("Changes saved", "Your profile is up to date.");
}
```

| Method | What it does |
| --- | --- |
| `info(title, body)` | Adds an info toast |
| `success(title, body)` | Adds a success toast |
| `warning(title, body)` | Adds a warning toast |
| `danger(title, body)` | Adds a danger toast |
| `push(title, body, variant, duration_ms)` | Adds a toast with its own time. `None` uses the Toaster's, and `Some(0)` keeps it open |
| `dismiss(id)` | Removes one toast |
| `clear()` | Removes them all |

The methods that add a toast return its id, for `dismiss`. Pass `""` to leave out the title or the body.

## Toaster inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `queue` | `ToastQueue` | required | The toasts to show |
| `position` | `&'static str` | `"bottom-end"` | `bottom-end`, `top-end`, `bottom-start`, or `top-start` |
| `duration_ms` | `i32` | `5000` | Milliseconds before each toast closes. `0` keeps them open |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

Toast is always in the bottom right corner. If a page uses both, give Toaster another `position` so they do not overlap.

## Accessibility

The timer pauses while the pointer or focus is on the toast. Escape closes it when focus is inside.

In Toaster, dismissing a toast with the keyboard moves focus to the next one. After the last toast, or after a click on Dismiss, focus goes back to where it was before.

Screen readers announce danger at once, with `role="alert"`, and the others when they are next idle.

Keep Toast and Toaster on the page, and change `open` or the queue. Screen readers only announce a region that was already there.
