# Switch

On/off control with `role="switch"`. The page owns a `Signal<bool>` as `checked`. Prefer Switch for immediate settings; use Checkbox for values submitted with a form.

```
<Switch checked="{{ state.alerts.clone() }}">Email alerts</Switch>
```
