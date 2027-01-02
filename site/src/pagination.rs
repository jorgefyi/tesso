//! Pagination copied by `tesso add pagination`.
//!
//! Moves through the pages of a list of known length. `page` is a
//! `Signal<usize>` that starts at 1, and `total` is how many items there are.
//! `per_page` is how many fit on a page (default 10). `total` and `per_page`
//! are `Live<usize>`, so they can change. `label` names the navigation, and
//! `class` adds your own classes.
//!
//! It does not cut your list. Use `page_range` for that where you build the
//! rows: `rows[page_range(page, per_page, rows.len())]`.
//!
//! When the list gets shorter than the current page, `page` moves to the last
//! page there is. An empty list leaves it alone, because the items may still be
//! loading.

use std::ops::Range;

use fusor::prelude::*;

use crate::live::Live;

/// The most numbers and gaps shown at once.
const MAX_SLOTS: usize = 7;

#[derive(fusor::Inputs)]
pub struct PaginationInputs {
    pub page: Signal<usize>,
    pub total: Live<usize>,
    #[input(default = 10.into())]
    pub per_page: Live<usize>,
    #[input(default = "Pagination")]
    pub label: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Pagination {
    page: Signal<usize>,
    total: Live<usize>,
    per_page: Live<usize>,
    label: &'static str,
    class: &'static str,
    _clamp: Effect,
}

impl fusor::FromInputs for Pagination {
    type Inputs = PaginationInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: PaginationInputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let clamp = effect({
            let (page, total, per_page) = (inputs.page.clone(), inputs.total.clone(), inputs.per_page.clone());
            move || {
                let (current, total) = (page.get(), total.get());
                let valid = valid_page(current, per_page.get(), total);
                if total > 0 && valid != current {
                    page.set(valid);
                }
            }
        });
        Ok(Self {
            page: inputs.page,
            total: inputs.total,
            per_page: inputs.per_page,
            label: inputs.label,
            class: inputs.class,
            _clamp: clamp,
        })
    }
}

impl Pagination {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-pagination");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn current(&self) -> usize {
        valid_page(self.page.get(), self.per_page.get(), self.total.get())
    }

    fn count(&self) -> usize {
        page_count(self.per_page.get(), self.total.get())
    }

    fn summary(&self) -> String {
        summary(self.page.get(), self.per_page.get(), self.total.get())
    }

    fn slots(&self) -> Vec<Slot> {
        slots(self.current(), self.count())
    }

    fn aria_current(&self, slot: Slot) -> Option<&'static str> {
        (slot == Slot::Page(self.current())).then_some("page")
    }

    /// Not `disabled`, which would drop keyboard focus on the last press.
    fn at_start(&self) -> Option<&'static str> {
        (self.current() == 1).then_some("true")
    }

    fn at_end(&self) -> Option<&'static str> {
        (self.current() == self.count()).then_some("true")
    }

    fn go(&self, slot: Slot) {
        if let Slot::Page(page) = slot {
            self.page.set(page);
        }
    }

    fn step(&self, by: isize) {
        let next = self.current().saturating_add_signed(by).clamp(1, self.count());
        if next != self.page.get() {
            self.page.set(next);
        }
    }
}

/// A page number, or a gap where numbers are left out.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Slot {
    Page(usize),
    GapBefore,
    GapAfter,
}

impl Slot {
    fn is_gap(self) -> bool {
        !matches!(self, Self::Page(_))
    }

    fn text(self) -> String {
        match self {
            Self::Page(page) => page.to_string(),
            _ => String::new(),
        }
    }

    fn label(self) -> Option<String> {
        match self {
            Self::Page(page) => Some(format!("Page {page}")),
            _ => None,
        }
    }
}

/// How many pages the items need. An empty list still has one.
fn page_count(per_page: usize, total: usize) -> usize {
    total.div_ceil(per_page.max(1)).max(1)
}

fn valid_page(page: usize, per_page: usize, total: usize) -> usize {
    page.clamp(1, page_count(per_page, total))
}

/// Which items are on a page, for slicing a list. A page past the end gives the
/// last one.
pub fn page_range(page: usize, per_page: usize, total: usize) -> Range<usize> {
    let per_page = per_page.max(1);
    let start = (valid_page(page, per_page, total) - 1) * per_page;
    start..start.saturating_add(per_page).min(total)
}

fn summary(page: usize, per_page: usize, total: usize) -> String {
    let range = page_range(page, per_page, total);
    if range.is_empty() {
        return String::from("0 of 0");
    }
    format!("{} to {} of {total}", range.start + 1, range.end)
}

/// The first page, the last page, and the ones around `current`. Long lists
/// always get the same number of slots, so the buttons stay in place.
fn slots(current: usize, count: usize) -> Vec<Slot> {
    if count <= MAX_SLOTS {
        return (1..=count).map(Slot::Page).collect();
    }
    let edge = MAX_SLOTS - 2;
    let (from, to) = if current < edge {
        (1, edge)
    } else if current > count + 1 - edge {
        (count + 1 - edge, count)
    } else {
        (current - 1, current + 1)
    };
    let mut out = Vec::with_capacity(MAX_SLOTS);
    if from > 1 {
        out.extend([Slot::Page(1), Slot::GapBefore]);
    }
    out.extend((from..=to).map(Slot::Page));
    if to < count {
        out.extend([Slot::GapAfter, Slot::Page(count)]);
    }
    out
}

fusor::template!("web/components/pagination.html");

#[cfg(test)]
mod tests {
    use super::*;

    fn shown(current: usize, count: usize) -> String {
        let text = |slot: Slot| if slot.is_gap() { "…".to_owned() } else { slot.text() };
        slots(current, count).into_iter().map(text).collect::<Vec<_>>().join(" ")
    }

    #[test]
    fn counts_the_pages() {
        assert_eq!(page_count(8, 0), 1);
        assert_eq!(page_count(8, 8), 1);
        assert_eq!(page_count(8, 9), 2);
        assert_eq!(page_count(8, 16), 2);
        assert_eq!(page_count(0, 3), 3);
    }

    #[test]
    fn a_page_is_kept_inside_the_list() {
        assert_eq!(valid_page(0, 8, 15), 1);
        assert_eq!(valid_page(2, 8, 15), 2);
        assert_eq!(valid_page(9, 8, 15), 2);
        assert_eq!(valid_page(9, 8, 0), 1);
    }

    #[test]
    fn a_range_slices_the_list() {
        assert_eq!(page_range(1, 8, 15), 0..8);
        assert_eq!(page_range(2, 8, 15), 8..15);
        assert_eq!(page_range(5, 8, 15), 8..15);
        assert_eq!(page_range(3, 8, 0), 0..0);
        assert_eq!(page_range(1, 0, 2), 0..1);
        assert_eq!(page_range(1, usize::MAX, 4), 0..4);
    }

    #[test]
    fn the_summary_counts_from_one() {
        assert_eq!(summary(1, 8, 15), "1 to 8 of 15");
        assert_eq!(summary(2, 8, 15), "9 to 15 of 15");
        assert_eq!(summary(1, 8, 1), "1 to 1 of 1");
        assert_eq!(summary(1, 8, 0), "0 of 0");
    }

    #[test]
    fn a_short_list_shows_every_page() {
        assert_eq!(shown(1, 1), "1");
        assert_eq!(shown(4, 7), "1 2 3 4 5 6 7");
    }

    #[test]
    fn a_long_list_has_gaps() {
        assert_eq!(shown(1, 8), "1 2 3 4 5 … 8");
        assert_eq!(shown(4, 8), "1 2 3 4 5 … 8");
        assert_eq!(shown(5, 8), "1 … 4 5 6 7 8");
        assert_eq!(shown(5, 9), "1 … 4 5 6 … 9");
        assert_eq!(shown(6, 9), "1 … 5 6 7 8 9");
        assert_eq!(shown(12, 24), "1 … 11 12 13 … 24");
        assert_eq!(shown(24, 24), "1 … 20 21 22 23 24");
    }

    #[test]
    fn a_long_list_always_fills_the_same_slots() {
        for count in 8..30 {
            for current in 1..=count {
                let slots = slots(current, count);
                assert_eq!(slots.len(), MAX_SLOTS, "{current} of {count}");
                assert!(slots.contains(&Slot::Page(current)), "{current} of {count}");
            }
        }
    }
}
