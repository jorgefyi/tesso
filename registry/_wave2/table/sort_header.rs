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

    /// The order after pressing the header of `column`.
    fn pressed(self, column: &'static str) -> Self {
        Self { column, descending: self.column == column && !self.descending }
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
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl SortHeader {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-sort-header");
        if self.align == "end" {
            out.push_str(" tesso-table-end");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn aria_sort(&self) -> Option<&'static str> {
        let sort = self.sort.get();
        (sort.column == self.column).then_some(if sort.descending { "descending" } else { "ascending" })
    }

    fn press(&self) {
        self.sort.set(self.sort.get().pressed(self.column));
    }
}

fusor::template!("web/components/sort_header.html");

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_table_can_start_unsorted() {
        let sort = Sort::ascending("");
        assert_eq!(sort.column, "");
        assert!(!sort.descending);
        assert_eq!(sort.pressed("name"), Sort::ascending("name"));
    }

    #[test]
    fn pressing_a_column_again_turns_the_order_around() {
        let first = Sort::ascending("").pressed("name");
        let second = first.pressed("name");
        assert_eq!(first, Sort::ascending("name"));
        assert_eq!(second, Sort::descending("name"));
        assert_eq!(second.pressed("name"), Sort::ascending("name"));
    }

    #[test]
    fn another_column_starts_ascending() {
        assert_eq!(Sort::ascending("name").pressed("total"), Sort::ascending("total"));
        assert_eq!(Sort::descending("name").pressed("total"), Sort::ascending("total"));
    }

    #[test]
    fn apply_reverses_only_a_descending_order() {
        assert_eq!(Sort::ascending("name").apply(Ordering::Less), Ordering::Less);
        assert_eq!(Sort::descending("name").apply(Ordering::Less), Ordering::Greater);
        assert_eq!(Sort::descending("name").apply(Ordering::Equal), Ordering::Equal);
    }
}
