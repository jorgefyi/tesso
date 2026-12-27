# Alert

Inline status banner. `variant` is `info` (the default), `success`, `warning`, or `danger`. An empty `title` hides the title line. Danger uses `role="alert"`; the others use `role="status"`. Colors stay on the starter token set. Not dismissible and not a toast; use [Toast](/docs/toast) for transient messages.

```
<Alert variant="warning" title="Heads up">
  <p>Check failed on a foreground/background pair.</p>
</Alert>
```
