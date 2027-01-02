# Tabs

Switches between panels in the same place. Adding it copies TabList, Tab, and TabPanel.

```
npx tesso-ui add tabs
```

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

## TabList inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | Names the set for screen readers |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Tab inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `group` | `&'static str` | required | Use the same id for the whole set, unique on the page |
| `value` | `&'static str` | required | Identifies this tab and its panel |
| `selected` | `Signal<String>` | required | Share one signal across the set |
| `disabled` | `bool` | `false` | Turns the tab off, and arrow keys skip it |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## TabPanel inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `group` | `&'static str` | required | The same `group` as its tab |
| `value` | `&'static str` | required | The same `value` as its tab |
| `selected` | `Signal<String>` | required | The same signal as its tab |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Keyboard

| Key | What it does |
| --- | --- |
| `Arrow Left` / `Arrow Right` | Selects the previous or next tab |
| `Home` / `End` | Selects the first or last tab |

## Notes

On a narrow screen the list scrolls sideways.

To show a count beside a name, put it in a `<span class="tesso-tab-count">` inside the tab.

Start the signal on one of the tab values, or the keyboard cannot reach the tabs.
