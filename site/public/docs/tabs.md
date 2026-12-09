# Tabs

`add tabs` copies TabList, Tab, and TabPanel. TabList is the `role="tablist"` container; `label` names it. Each Tab and TabPanel takes the same `group` (an id prefix, unique on the page), a `value`, and the shared `Signal<String>` as `selected`. The selected tab has `aria-selected="true"` and is the only tab in the tab order; its panel is shown and the others are `hidden`. `aria-controls` and `aria-labelledby` link each tab and panel.

Arrow Left and Arrow Right move to the previous or next enabled tab and select it, wrapping at the ends. Home and End jump to the first and last. Start the signal on one of the values so keyboard users can reach the list. Set `disabled` on a Tab to skip it.

```
<TabList label="Account settings">
  <Tab group="settings" value="account" selected="{{ state.tab.clone() }}">Account</Tab>
  <Tab group="settings" value="password" selected="{{ state.tab.clone() }}">Password</Tab>
</TabList>
<TabPanel group="settings" value="account" selected="{{ state.tab.clone() }}">
  <p>Name and email.</p>
</TabPanel>
<TabPanel group="settings" value="password" selected="{{ state.tab.clone() }}">
  <p>Change your password.</p>
</TabPanel>
```
