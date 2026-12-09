# Toast

Transient message in a live region fixed to the bottom-right corner. The page owns a `Signal<bool>` and passes it as `open`: set it to true to show the toast. The Dismiss button, Escape while focus is inside, and the timer set it back to false. `duration_ms` is how long it stays open (default 5000); `0` keeps it until dismissed. The timer pauses while the pointer or keyboard focus is on the toast and restarts when it leaves.

The region stays mounted, so assistive tech is already listening when the message appears. `variant` is `info` (the default), `success`, or `danger`. Danger uses `role="alert"`; the others use `role="status"`. An empty `title` hides the title line. Use Alert for an inline banner that stays on the page.

```
<Toast open="{{ state.saved.clone() }}" title="Saved" variant="success">
  <p>Your settings were updated.</p>
</Toast>
```
