# Select

Native single-choice select. The page owns a `Signal<String>` and passes it as `value`, with `<option>` elements as children. Fusor's `bind` keeps the signal and the chosen option in sync; an option without a `value` attribute stands for its text. Start the signal on one of the option values, or on `""` with a placeholder `<option value="">`. `size` is `sm`, `md` (the default), or `lg`. `disabled` and `invalid` work like Input. Pair with Label via matching `id` / `for_id`.

```
<Label for_id="plan">Plan</Label>
<Select id="plan" value="{{ state.plan.clone() }}">
  <option value="free">Free</option>
  <option value="pro">Pro</option>
  <option value="team">Team</option>
</Select>
```
