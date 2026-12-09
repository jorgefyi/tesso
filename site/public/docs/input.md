# Input

Controlled single-line field. The page owns a `Signal<String>` and passes it as `value`; typing writes back into that signal. `type_name` maps to the native `type` attribute. `size` is `sm`, `md` (the default), or `lg`. Pair with Label via matching `id` / `for_id`.

```
<Label for_id="email">Email</Label>
<Input id="email" type_name="email" value="{{ state.email.clone() }}"></Input>
```
