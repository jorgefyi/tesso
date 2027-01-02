# Table

Rows and columns of data. It is a native `<table>` that scrolls sideways on small screens.

```
npx tesso-ui add table
```

```
<Table label="Invoices">
  <thead>
    <tr>
      <SortHeader column="customer" sort="{{ state.sort.clone() }}">Customer</SortHeader>
      <th scope="col">Status</th>
      <SortHeader column="amount" align="end" sort="{{ state.sort.clone() }}">Amount</SortHeader>
    </tr>
  </thead>
  <tbody>
    <ForEach items="{{ state.invoices() }}" key="{{ |invoice| invoice.customer }}" item="invoice">
      <tr>
        <th scope="row">{{ invoice.get().customer }}</th>
        <td>{{ invoice.get().status }}</td>
        <td class="tesso-table-end">{{ invoice.get().amount() }}</td>
      </tr>
    </ForEach>
  </tbody>
</Table>
```

## Table inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `&'static str` | required | Names the table for screen readers |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

Write `<thead>`, `<tbody>`, and `<tfoot>` inside as you would in any table. `<ForEach>` has to be the only thing in its `<tbody>`.

## SortHeader inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `column` | `&'static str` | required | The name of this column in `Sort` |
| `sort` | `Signal<Sort>` | required | The current order. Every header in the table shares it |
| `align` | `&'static str` | `"start"` | `start` or `end` |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Sorting

SortHeader changes the signal. Your code sorts the rows, so the same header works when a server does it.

```
use crate::sort_header::{Sort, SortHeader};

// In your state: sort: signal(Sort::ascending("customer"))
fn invoices(&self) -> Vec<Invoice> {
    let sort = self.sort.get();
    let mut rows = self.all.get();
    rows.sort_by(|a, b| {
        sort.apply(match sort.column {
            "amount" => a.cents.cmp(&b.cents),
            _ => a.customer.cmp(&b.customer),
        })
    });
    rows
}
```

The first press sorts smallest first, and the next one turns the order around. For a table with no sorted column at first, start with `Sort::ascending("")`.

## Selected rows

Set `aria-selected` on the `<tr>`. A selected row has a light tint and a line on its leading edge.

```
<tr aria-selected="{{ state.is_picked(invoice.get().customer).to_string() }}">
```

`is_picked` returns a `bool`. Give each row a checkbox too, so that people can select it with the keyboard.

## Notes

Give a column of numbers the class `tesso-table-end` on each `<td>`, and `align="end"` on its SortHeader. It lines up the digits on the right. A plain `<th>` takes the class too.

Use `<th scope="row">` for the cell that names each row. Screen readers read it with the other cells.

The table can take focus, so arrow keys scroll it when it is too wide.
