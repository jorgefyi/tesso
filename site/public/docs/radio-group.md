# Radio Group

`add radio-group` copies two components. RadioGroup is a native `<fieldset>` whose `legend` names the set; `orientation` is `vertical` (the default) or `horizontal`, and `disabled` disables every radio inside. Radio is one native radio with a label slot. Every Radio in a group shares the same `name` and the same `Signal<String>` as `selected`; the radio whose `value` equals the signal is checked, and choosing one writes its `value` back. Arrow keys move between radios with the same `name`, natively.

```
<RadioGroup legend="Shipping">
  <Radio name="shipping" value="standard" selected="{{ state.shipping.clone() }}">Standard</Radio>
  <Radio name="shipping" value="express" selected="{{ state.shipping.clone() }}">Express</Radio>
</RadioGroup>
```
