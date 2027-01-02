# Empty State

What to show where a list, a table, or a page has nothing in it.

```
npx tesso-ui add empty-state
```

```
<EmptyState title="No invoices yet" description="Invoices you send show up here, with what is paid and what is late.">
  <template slot="icon"><Icon name="inbox"></Icon></template>
  <template slot="actions">
    <Button on_press="{{ state.create.clone() }}">New invoice</Button>
  </template>
</EmptyState>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | `&'static str` | `""` | Says what is missing |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can change. It wins over `title` unless it is empty |
| `description` | `&'static str` | `""` | Says why, or what to do next |
| `live_description` | `Live<String>` | `String::new().into()` | A description that can change. It wins over `description` unless it is empty |
| `level` | `u8` | `2` | The heading level of the title, from 1 to 6 |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Slots

| Slot | What goes in it |
| --- | --- |
| `icon` | An [Icon](/docs/icon) or a picture, above the title |
| `actions` | Buttons or links, at the bottom |
| The children | Anything else, between the description and the actions |

Leave out a slot and it takes no space.

## Notes

A list can be empty for two reasons, so say which one it is. Before there is anything, offer a way to add the first item. When a search or filter matches nothing, offer a way to clear it:

```
<EmptyState live_title="{{ state.no_matches() }}" description="Try another name.">
  <template slot="actions">
    <Button variant="secondary" on_press="{{ state.clear_search.clone() }}">Clear search</Button>
  </template>
</EmptyState>
```

Set `level` to one more than the heading above it. Under the page's `<h1>`, the default is right.

While the list is still loading, use [Skeleton](/docs/skeleton) or [Spinner](/docs/spinner). When loading failed, use an [Alert](/docs/alert).
