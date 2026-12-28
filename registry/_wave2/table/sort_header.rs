//! SortHeader copied by `tesso add table`.
//!
//! The `<th>` of a column people can sort by. Every SortHeader in a table
//! shares one `Signal<Sort>`. Pressing one sorts by its `column`, and pressing
//! it again turns the order around.
//!
//! It does not move any rows. Read the signal where you build the rows, and
//! sort them there or ask your server for them in that order.

// A table without sorting leaves this file unused.
#![allow(dead_code)]

use std::cmp::Ordering;

use fusor::prelude::*;

/// Which column the rows are sorted by.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Sort {
    pub column: &'static str,
    pub descending: bool,
}

impl Sort {
    pub fn ascending(column: &'static str) -> Self {
        Self { column, descending: false }
    }

    pub fn descending(column: &'static str) -> Self {
        Self { column, descending: true }
    }

    /// Turns a smallest-first comparison around when the order is descending.
    pub fn apply(&self, ordering: Ordering) -> Ordering {
        if self.descending { ordering.reverse() } else { ordering }
    }
}

#[derive(FromInputs)]
pub struct SortHeader {
    #[input]
    column: &'static str,
    #[input]
    sort: Signal<Sort>,
    #[input(default = "start")]
    align: &'static str,
}

impl SortHeader {
    fn aria_sort(&self) -> Option<&'static str> {
        let sort = self.sort.get();
        (sort.column == self.column).then_some(if sort.descending { "descending" } else { "ascending" })
    }

    fn press(&self) {
        let sort = self.sort.get();
        self.sort.set(Sort {
            column: self.column,
            descending: sort.column == self.column && !sort.descending,
        });
    }
}

fusor::template!("web/components/sort_header.html");
