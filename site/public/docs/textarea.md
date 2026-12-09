# Textarea

Controlled multi-line field. The page owns a `Signal<String>` as `value`. `rows` defaults to `4`. Auto-resize is out of scope. Pair with Label via matching `id` / `for_id`.

```
<Label for_id="bio">Bio</Label>
<Textarea id="bio" value="{{ state.bio.clone() }}"></Textarea>
```
