# Card

A surface with a title, a body, and a footer.

```
npx tesso-ui add card
```

```
<Card title="Shift" description="A short line under the title.">
  <p>Body text.</p>
  <template slot="footer">Footer</template>
</Card>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | `&'static str` | `""` | Left out when empty |
| `description` | `&'static str` | `""` | Left out when empty |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can [follow a signal](/docs/components#components-values-that-change). Replaces `title` unless it is empty |
| `live_description` | `Live<String>` | `String::new().into()` | The same for `description` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

For text that changes while the app runs, pass a signal:

```
<Card live_title="{{ state.project_name.clone().into() }}">
  <p>Body text.</p>
</Card>
```

## Slots

Children go in the body. `<template slot="footer">` fills the footer.
