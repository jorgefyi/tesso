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
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

Children go in the body. `<template slot="footer">` fills the footer.
