//! Data Table copied by `tesso add data-table`.
//!
//! A whole page: a list of invoices people can search, filter, sort, select,
//! and go through page by page. Your app owns the list and passes it in. The
//! page says what people want done with `on_mark_paid` and `on_delete`, and
//! your app changes the list.
//!
//! To show something other than invoices, change `Invoice`, the `found` rules,
//! and the columns in `web/components/screens/data_table.html`.

use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::badge::Badge;
use crate::checkbox::Checkbox;
use crate::dialog::Dialog;
use crate::empty_state::EmptyState;
use crate::icon::Icon;
use crate::input::Input;
use crate::live::Live;
use crate::menu::Menu;
use crate::menu_item::MenuItem;
use crate::pagination::{Pagination, page_range};
use crate::sort_header::{Sort, SortHeader};
use crate::spinner::Spinner;
use crate::tab::Tab;
use crate::tab_list::TabList;
use crate::table::Table;

const PER_PAGE: usize = 8;

/// The `group` of the tabs. Their ids start with it.
const TABS: &str = "tesso-data-table";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Invoice {
    pub id: String,
    pub customer: String,
    /// Dates are `2027-01-31`, so they sort as text.
    pub issued: String,
    pub due: String,
    pub cents: u64,
    pub status: Status,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Draft,
    Sent,
    Overdue,
    Paid,
}

impl Status {
    fn name(self) -> &'static str {
        match self {
            Self::Draft => "Draft",
            Self::Sent => "Sent",
            Self::Overdue => "Overdue",
            Self::Paid => "Paid",
        }
    }

    fn tone(self) -> &'static str {
        match self {
            Self::Draft => "secondary",
            Self::Sent => "info",
            Self::Overdue => "danger",
            Self::Paid => "success",
        }
    }
}

/// Runs with the ids of the invoices.
pub type OnInvoices = Rc<dyn Fn(Vec<String>)>;

#[derive(fusor::Inputs)]
pub struct DataTableInputs {
    pub invoices: Live<Vec<Invoice>>,
    #[input(default = false.into())]
    pub loading: Live<bool>,
    pub on_mark_paid: OnInvoices,
    pub on_delete: OnInvoices,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct DataTable {
    invoices: Live<Vec<Invoice>>,
    loading: Live<bool>,
    on_mark_paid: OnInvoices,
    on_delete: OnInvoices,
    class: &'static str,
    /// `All`, or the name of a status.
    tab: Signal<String>,
    search: Signal<String>,
    sort: Signal<Sort>,
    page: Signal<usize>,
    /// Ids, because the rows move.
    picked: Signal<Vec<String>>,
    page_picked: Signal<bool>,
    deleting: Signal<Vec<String>>,
    confirm_open: Signal<bool>,
    /// What the tab and the search leave, in order.
    found: Memo<Vec<Invoice>>,
    /// The ones on this page.
    shown: Memo<Vec<Invoice>>,
    _effects: [Effect; 3],
}

impl fusor::FromInputs for DataTable {
    type Inputs = DataTableInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: DataTableInputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let tab = signal("All".to_owned());
        let search = signal(String::new());
        let sort = signal(Sort::descending("issued"));
        let page = signal(1);
        let picked = signal(Vec::<String>::new());
        let page_picked = signal(false);
        let found = memo({
            let (invoices, tab, search, sort) = (inputs.invoices.clone(), tab.clone(), search.clone(), sort.clone());
            move || find_invoices(invoices.get(), &tab.get(), &search.get(), sort.get())
        });
        let shown = memo({
            let (found, page) = (found.clone(), page.clone());
            move || {
                let found = found.get();
                found[page_range(page.get(), PER_PAGE, found.len())].to_vec()
            }
        });
        let first_page = effect({
            let (tab, search, sort, page) = (tab.clone(), search.clone(), sort.clone(), page.clone());
            move || {
                (tab.get(), search.get(), sort.get());
                page.set(1);
            }
        });
        // Rows out of sight are easy to forget, so another tab starts with none selected.
        let forget = effect({
            let (tab, picked) = (tab.clone(), picked.clone());
            move || {
                tab.get();
                picked.set(Vec::new());
            }
        });
        let check_all = effect({
            let (shown, picked, page_picked) = (shown.clone(), picked.clone(), page_picked.clone());
            move || {
                let (shown, picked) = (shown.get(), picked.get());
                page_picked.set(!shown.is_empty() && shown.iter().all(|row| picked.contains(&row.id)));
            }
        });
        Ok(Self {
            invoices: inputs.invoices,
            loading: inputs.loading,
            on_mark_paid: inputs.on_mark_paid,
            on_delete: inputs.on_delete,
            class: inputs.class,
            tab,
            search,
            sort,
            page,
            picked,
            page_picked,
            deleting: signal(Vec::new()),
            confirm_open: signal(false),
            found,
            shown,
            _effects: [first_page, forget, check_all],
        })
    }
}

impl DataTable {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-data-table");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn summary(&self) -> String {
        summary(&self.invoices.get())
    }

    fn count(&self, tab: &str) -> String {
        self.invoices.get().iter().filter(|invoice| in_tab(invoice, tab)).count().to_string()
    }

    /// The tabs share one panel, so its ids follow the selected one.
    fn panel_id(&self) -> String {
        format!("{TABS}-panel-{}", self.tab.get())
    }

    fn tab_id(&self) -> String {
        format!("{TABS}-tab-{}", self.tab.get())
    }

    fn total(&self) -> Derived<usize> {
        let found = self.found.clone();
        derived(move || found.get().len())
    }

    fn is_empty(&self) -> bool {
        self.found.get().is_empty()
    }

    /// Which message stands where the rows would be.
    fn is_waiting(&self) -> bool {
        self.loading.get() && self.invoices.get().is_empty()
    }

    fn has_none(&self) -> bool {
        !self.loading.get() && self.invoices.get().is_empty()
    }

    fn has_no_match(&self) -> bool {
        self.is_empty() && !self.invoices.get().is_empty()
    }

    fn clear_filters(&self) {
        self.tab.set("All".to_owned());
        self.search.set(String::new());
        focus("tesso-data-table-search".to_owned());
    }

    // Selecting

    /// The selected ids that are still in the list.
    fn chosen(&self) -> Vec<String> {
        let picked = self.picked.get();
        self.invoices.get().into_iter().map(|invoice| invoice.id).filter(|id| picked.contains(id)).collect()
    }

    fn has_chosen(&self) -> bool {
        !self.chosen().is_empty()
    }

    fn chosen_text(&self) -> String {
        match self.chosen().len() {
            0 => String::new(),
            count => format!("{count} selected"),
        }
    }

    fn is_picked(&self, id: &str) -> bool {
        self.picked.get().iter().any(|picked| picked == id)
    }

    fn pick(&self, id: String) {
        self.picked.update(|picked| match picked.iter().position(|one| *one == id) {
            Some(index) => {
                picked.remove(index);
            }
            None => picked.push(id),
        });
    }

    fn some_picked(&self) -> Derived<bool> {
        let (shown, picked) = (self.shown.clone(), self.picked.clone());
        derived(move || {
            let (shown, picked) = (shown.get(), picked.get());
            let count = shown.iter().filter(|row| picked.contains(&row.id)).count();
            count > 0 && count < shown.len()
        })
    }

    /// Selects the whole page, or clears it when all of it is selected.
    fn pick_page(&self) {
        let shown: Vec<String> = self.shown.get().into_iter().map(|row| row.id).collect();
        self.picked.update(|picked| {
            let all = shown.iter().all(|id| picked.contains(id));
            picked.retain(|id| !shown.contains(id));
            if !all {
                picked.extend(shown);
            }
        });
    }

    fn clear_picked(&self) {
        self.picked.set(Vec::new());
        focus(self.panel_id());
    }

    // Acting

    fn mark_paid(&self, id: String) -> Rc<dyn Fn()> {
        let on_mark_paid = self.on_mark_paid.clone();
        Rc::new(move || on_mark_paid(vec![id.clone()]))
    }

    fn mark_chosen_paid(&self) {
        (self.on_mark_paid)(self.chosen());
        self.clear_picked();
    }

    fn ask_delete(&self, id: String) -> Rc<dyn Fn()> {
        let (deleting, open) = (self.deleting.clone(), self.confirm_open.clone());
        Rc::new(move || {
            deleting.set(vec![id.clone()]);
            open.set(true);
        })
    }

    fn ask_delete_chosen(&self) {
        self.deleting.set(self.chosen());
        self.confirm_open.set(true);
    }

    fn keep(&self) {
        self.confirm_open.set(false);
    }

    fn delete(&self) {
        let ids = self.deleting.get();
        self.confirm_open.set(false);
        self.picked.update(|picked| picked.retain(|id| !ids.contains(id)));
        (self.on_delete)(ids);
        // The row that opened the dialog is going away.
        focus(self.panel_id());
    }

    fn delete_title(&self) -> Derived<String> {
        let deleting = self.deleting.clone();
        derived(move || match deleting.get().as_slice() {
            [id] => format!("Delete {id}?"),
            ids => format!("Delete {} invoices?", ids.len()),
        })
    }

    // Rows. Components read their inputs once, so what can change is derived from the id.

    fn actions_label(&self, id: String) -> String {
        format!("Actions for {id}")
    }

    fn status(&self, id: String) -> Derived<Status> {
        let invoices = self.invoices.clone();
        derived(move || {
            let invoices = invoices.get();
            invoices.iter().find(|invoice| invoice.id == id).map_or(Status::Draft, |invoice| invoice.status)
        })
    }

    fn tone(&self, id: String) -> Derived<String> {
        let status = self.status(id);
        derived(move || status.get().tone().to_owned())
    }

    fn is_paid(&self, id: String) -> Derived<bool> {
        let status = self.status(id);
        derived(move || status.get() == Status::Paid)
    }
}

impl Invoice {
    fn select_label(&self) -> String {
        format!("Select {}", self.id)
    }

    fn amount(&self) -> String {
        money(self.cents)
    }

    /// The year is left out, because there is little room for it.
    fn due_soon(&self) -> String {
        format!("Due {}", short_date(&self.due).split(',').next().unwrap_or_default())
    }

    fn is_overdue(&self) -> bool {
        self.status == Status::Overdue
    }
}

fn in_tab(invoice: &Invoice, tab: &str) -> bool {
    tab == "All" || invoice.status.name() == tab
}

fn find_invoices(mut invoices: Vec<Invoice>, tab: &str, search: &str, sort: Sort) -> Vec<Invoice> {
    let search = search.trim().to_lowercase();
    invoices.retain(|invoice| {
        in_tab(invoice, tab) && [&invoice.id, &invoice.customer].into_iter().any(|text| text.to_lowercase().contains(&search))
    });
    invoices.sort_by(|a, b| {
        sort.apply(match sort.column {
            "customer" => a.customer.to_lowercase().cmp(&b.customer.to_lowercase()),
            "number" => a.id.cmp(&b.id),
            "due" => a.due.cmp(&b.due),
            "amount" => a.cents.cmp(&b.cents),
            _ => a.issued.cmp(&b.issued),
        })
    });
    invoices
}

fn summary(invoices: &[Invoice]) -> String {
    let sum = |wanted: &[Status]| invoices.iter().filter(|one| wanted.contains(&one.status)).map(|one| one.cents).sum();
    match (sum(&[Status::Sent, Status::Overdue]), sum(&[Status::Overdue])) {
        (0, _) => "Nothing outstanding".to_owned(),
        (open, 0) => format!("{} outstanding", money(open)),
        (open, late) => format!("{} outstanding, {} of it overdue", money(open), money(late)),
    }
}

/// `184000` is `$1,840.00`.
fn money(cents: u64) -> String {
    let whole = (cents / 100).to_string();
    let mut out = String::from("$");
    for (index, digit) in whole.chars().enumerate() {
        if index > 0 && (whole.len() - index) % 3 == 0 {
            out.push(',');
        }
        out.push(digit);
    }
    format!("{out}.{:02}", cents % 100)
}

/// `2027-01-31` is `Jan 31, 2027`. Anything else stays as it is.
fn short_date(date: &str) -> String {
    const MONTHS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let parts = || {
        let mut parts = date.split('-');
        let (year, month, day) = (parts.next()?, parts.next()?.parse::<usize>().ok()?, parts.next()?.parse::<u8>().ok()?);
        Some(format!("{} {day}, {year}", MONTHS.get(month.checked_sub(1)?)?))
    };
    parts().unwrap_or_else(|| date.to_owned())
}

/// Focuses by id on the next turn, when what was hidden is back.
fn focus(id: String) {
    let Some(window) = web_sys::window() else {
        return;
    };
    let action = Closure::once_into_js(move || {
        let element = web_sys::window().and_then(|window| window.document()).and_then(|document| document.get_element_by_id(&id));
        if let Some(element) = element.and_then(|element| element.dyn_into::<web_sys::HtmlElement>().ok()) {
            let _ = element.focus();
        }
    });
    let _ = window.set_timeout_with_callback(action.unchecked_ref());
}

fusor::template!("web/components/screens/data_table.html");

#[cfg(test)]
mod tests {
    use super::*;

    fn invoice(id: &str, customer: &str, issued: &str, cents: u64, status: Status) -> Invoice {
        Invoice { id: id.into(), customer: customer.into(), issued: issued.into(), due: issued.into(), cents, status }
    }

    fn list() -> Vec<Invoice> {
        vec![
            invoice("INV-1", "Juniper Books", "2026-12-22", 92_000, Status::Paid),
            invoice("INV-2", "atlas cycles", "2026-12-30", 184_000, Status::Sent),
            invoice("INV-3", "Lantern Theatre", "2026-12-04", 240_000, Status::Overdue),
        ]
    }

    fn ids(tab: &str, search: &str, sort: Sort) -> Vec<String> {
        find_invoices(list(), tab, search, sort).into_iter().map(|one| one.id).collect()
    }

    #[test]
    fn the_tab_and_the_search_narrow_the_list() {
        let newest = Sort::descending("issued");
        assert_eq!(ids("All", "", newest), ["INV-2", "INV-1", "INV-3"]);
        assert_eq!(ids("Paid", "", newest), ["INV-1"]);
        assert_eq!(ids("All", "  ATLAS ", newest), ["INV-2"]);
        assert_eq!(ids("All", "inv-3", newest), ["INV-3"]);
        assert!(ids("Paid", "atlas", newest).is_empty());
    }

    #[test]
    fn every_column_sorts() {
        assert_eq!(ids("All", "", Sort::ascending("customer")), ["INV-2", "INV-1", "INV-3"]);
        assert_eq!(ids("All", "", Sort::ascending("amount")), ["INV-1", "INV-2", "INV-3"]);
        assert_eq!(ids("All", "", Sort::descending("number")), ["INV-3", "INV-2", "INV-1"]);
        assert_eq!(ids("All", "", Sort::ascending("due")), ["INV-3", "INV-1", "INV-2"]);
    }

    #[test]
    fn the_summary_leaves_out_what_is_paid() {
        assert_eq!(summary(&list()), "$4,240.00 outstanding, $2,400.00 of it overdue");
        assert_eq!(summary(&list()[..2]), "$1,840.00 outstanding");
        assert_eq!(summary(&list()[..1]), "Nothing outstanding");
    }

    #[test]
    fn money_has_commas_and_cents() {
        assert_eq!(money(0), "$0.00");
        assert_eq!(money(99_905), "$999.05");
        assert_eq!(money(123_456_789), "$1,234,567.89");
    }

    #[test]
    fn dates_are_short() {
        assert_eq!(short_date("2027-01-05"), "Jan 5, 2027");
        assert_eq!(short_date("2027-13-05"), "2027-13-05");
        assert_eq!(short_date("soon"), "soon");
        assert_eq!(list()[0].due_soon(), "Due Dec 22");
    }
}
