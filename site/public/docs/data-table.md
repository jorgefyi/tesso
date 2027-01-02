# Data Table

A whole page for a list: tabs for each status, search, sorting, selecting, actions for each row, and pages. The list here is invoices. Change it to what your app has.

```
npx tesso-ui add data-table
```

```
<DataTable invoices="{{ state.invoices.clone().into() }}" on_mark_paid="{{ state.mark_paid.clone() }}" on_delete="{{ state.delete.clone() }}">
  <template slot="actions"><Button><Icon name="plus"></Icon>New invoice</Button></template>
</DataTable>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `invoices` | `Live<Vec<Invoice>>` | required | The whole list, in any order |
| `loading` | `Live<bool>` | `false.into()` | Shows a spinner while there is nothing in the list yet |
| `on_mark_paid` | `OnInvoices` | required | Runs with the ids to mark as paid |
| `on_delete` | `OnInvoices` | required | Runs with the ids to delete, after people confirm |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

`OnInvoices` is `Rc<dyn Fn(Vec<String>)>`. What you put in the `actions` slot goes beside the title.

## Connect it to your data

The page does not change the list itself. It calls you with the ids, and shows the list again when your signal changes:

```
use crate::data_table::{DataTable, Invoice, OnInvoices, Status};

let invoices = signal(Vec::<Invoice>::new());
let mark_paid: OnInvoices = {
    let invoices = invoices.clone();
    Rc::new(move |ids| {
        invoices.update(|invoices| {
            for invoice in invoices.iter_mut().filter(|invoice| ids.contains(&invoice.id)) {
                invoice.status = Status::Paid;
            }
        });
    })
};
```

## Make it yours

1. Change `Invoice` and `Status` in `src/data_table.rs` to your own data.
2. Change `find_invoices` in the same file. It decides what a tab and a search show, and how each column sorts.
3. Change the tabs and the columns in `web/components/screens/data_table.html`.

Columns with the class `tesso-data-table-wide` hide where there is little room. The due date then shows under the customer.

It searches and sorts in the browser, which is fine for some thousand rows. For more, ask your server for one page at a time.

## Notes

The box in the first column selects the page you see. The selection stays when you go to another page, and clears when you change tabs, so nobody deletes rows they can no longer see.

It goes well inside an [App Shell](/docs/app-shell).
