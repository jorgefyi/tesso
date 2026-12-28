//! Table copied by `tesso add table`.
//!
//! A native table that scrolls sideways when it is wider than its place. Put
//! `<thead>` and `<tbody>` inside. `label` names the table, and the area that
//! scrolls, for screen readers. That area takes focus so arrow keys can scroll
//! it.
//!
//! Add the class `tesso-table-end` to the `<th>` and `<td>` of a column of
//! numbers. For a column people can sort by, use SortHeader for its `<th>`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Table {
    #[input]
    label: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Table {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-table");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/table.html");
