# Pagination

Moves through the pages of a list when you know how long it is.

```
npx tesso-ui add pagination
```

```
<Pagination
  page="{{ state.page.clone() }}"
  total="{{ state.total().into() }}"
  per_page="{{ 4.into() }}"
  label="Customers"
></Pagination>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `page` | `Signal<usize>` | required | The current page. The first one is 1 |
| `total` | `Live<usize>` | required | How many items there are on all pages |
| `per_page` | `Live<usize>` | `10.into()` | How many items fit on a page |
| `label` | `&'static str` | `"Pagination"` | Names the navigation for screen readers |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Show the right rows

Pagination sets `page`. Your app decides what is on it. If all the items are in the app, cut the list with `page_range`, which never goes past the end:

```rust
use crate::pagination::page_range;

fn total(&self) -> Derived<usize> {
    let customers = self.customers.clone();
    derived(move || customers.get().len())
}

fn rows(&self) -> Vec<Customer> {
    let customers = self.customers.get();
    customers[page_range(self.page.get(), 4, customers.len())].to_vec()
}
```

If a server cuts the list, ask it for `page` and pass the total it gives back.

## When the total changes

When a filter makes the list shorter than the current page, `page` moves to the last page there is. An empty list leaves `page` alone, because the items may still be loading.

To go back to the first page on every new search, set `page` to 1 where you handle it.

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves through Previous, the page numbers, and Next |
| `Enter` / `Space` | Goes to that page |

Previous on the first page and Next on the last one stay focusable, so focus is not lost when you reach the end. They do nothing there.

## Notes

With more than seven pages, the numbers in between are left out. In a narrow place, such as a phone, Previous and Next show only their arrows, and the summary goes on its own line.

If you do not know the total, use two [buttons](/docs/button) for the previous and next page. If the whole list fits on a page or two, leave it whole.

Adding it also adds [Button](/docs/button), for its styles.
