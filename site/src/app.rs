use crate::field::Field;
use crate::input::Input;
use crate::label::Label;
use crate::textarea::Textarea;
use crate::checkbox::Checkbox;
use crate::switch::Switch;
use crate::badge::Badge;
use crate::alert::Alert;
use crate::separator::Separator;
use crate::spinner::Spinner;
use crate::select::Select;
use crate::combobox::Combobox;
use crate::combobox_option::ComboboxOption;
use crate::radio_group::RadioGroup;
use crate::radio::Radio;
use crate::tab_list::TabList;
use crate::tab::Tab;
use crate::tab_panel::TabPanel;
use crate::toast::Toast;
use crate::toaster::{ToastQueue, Toaster};
use crate::progress::Progress;
use crate::link::Link;
use crate::skeleton::Skeleton;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::{JsCast, JsValue};
use web_sys::Element;

use crate::button::Button;
use crate::card::Card;
use crate::dialog::Dialog;
use crate::theme_toggle::ThemeToggle;
use crate::menu::Menu;
use crate::menu_item::MenuItem;
use crate::tooltip::Tooltip;
use crate::sort_header::{Sort, SortHeader};
use crate::table::Table;
use crate::app_shell::AppShell;
use crate::nav_link::NavLink;
use crate::nav_group::NavGroup;
use crate::sheet::Sheet;
use crate::popover::Popover;
use crate::icon::Icon;
use crate::avatar::Avatar;
use crate::empty_state::EmptyState;
use crate::pagination::{Pagination, page_range};
use crate::accordion::Accordion;
use crate::accordion_item::AccordionItem;
use crate::sign_in::{Credentials, SignIn};
use crate::data_table::{self, DataTable, Status};
use crate::settings::{Profile, Settings};

#[derive(Clone, PartialEq)]
struct Invoice {
    customer: &'static str,
    status: &'static str,
    cents: u32,
}

impl Invoice {
    fn amount(&self) -> String {
        format!("${}.{:02}", self.cents / 100, self.cents % 100)
    }

    fn select_label(&self) -> String {
        format!("Select {}", self.customer)
    }

    fn tone(&self) -> &'static str {
        match self.status {
            "Paid" => "success",
            "Overdue" => "danger",
            _ => "info",
        }
    }
}

const INVOICES: [Invoice; 4] = [
    Invoice { customer: "Juniper Books", status: "Paid", cents: 24000 },
    Invoice { customer: "Atlas Cycles", status: "Overdue", cents: 9850 },
    Invoice { customer: "Morrow Coffee", status: "Paid", cents: 91025 },
    Invoice { customer: "Copper & Pine", status: "Sent", cents: 47500 },
];

/// For the Pagination demo.
const CUSTOMERS: [&str; 15] = [
    "Juniper Books", "Atlas Cycles", "Morrow Coffee", "Copper & Pine", "Field Notes Press",
    "Harbor Ceramics", "Lumen Optics", "North Loaf", "Orchard Supply", "Pallas Studio",
    "Quill Letterpress", "Ridge Outfitters", "Saffron Table", "Tidewater Sails", "Union Hardware",
];

/// Each framework's value and label, for the Combobox demo.
const FRAMEWORKS: [(&str, &str); 5] = [
    ("fusor", "Fusor"),
    ("leptos", "Leptos"),
    ("dioxus", "Dioxus"),
    ("yew", "Yew"),
    ("sycamore", "Sycamore"),
];

/// Variant, status, title, and note of each step, for the Alert, Badge, and Card demos.
const DEPLOY: [[&str; 4]; 3] = [
    ["info", "Deploying", "Deploying", "It takes about a minute."],
    ["success", "Live", "Your site is live", "Everyone sees version 42."],
    ["danger", "Failed", "The deploy failed", ""],
];

struct App {
    route: String,
    menu_open: Signal<bool>,
    file: Signal<String>,
    dialog_open: Signal<bool>,
    open_dialog: Rc<dyn Fn()>,
    terms_open: Signal<bool>,
    open_terms: Rc<dyn Fn()>,
    sheet_open: Signal<bool>,
    sheet_start_open: Signal<bool>,
    sheet_bottom_open: Signal<bool>,
    filters_open: Signal<bool>,
    customer: Signal<String>,
    overdue_only: Signal<bool>,
    saving: Signal<bool>,
    saves: Signal<u32>,
    signing_in: Signal<bool>,
    sign_in_error: Signal<String>,
    sign_in: Rc<dyn Fn(Credentials)>,
    bills: Signal<Vec<data_table::Invoice>>,
    pay_bills: data_table::OnInvoices,
    delete_bills: data_table::OnInvoices,
    profile: Signal<Profile>,
    saving_profile: Signal<bool>,
    save_profile: Rc<dyn Fn(Profile)>,
    close_dialog: Rc<dyn Fn()>,
    noop: Rc<dyn Fn()>,
    email: Signal<String>,
    bio: Signal<String>,
    tos: Signal<bool>,
    alerts: Signal<bool>,
    plan: Signal<String>,
    framework: Signal<String>,
    reviewer: Signal<String>,
    shipping: Signal<String>,
    tab: Signal<String>,
    sort: Signal<Sort>,
    picked: Signal<Vec<&'static str>>,
    deploy: Signal<usize>,
    advance_deploy: Rc<dyn Fn()>,
    customer_filter: Signal<String>,
    customer_page: Signal<usize>,
    order_page: Signal<usize>,
    faq_open: Signal<bool>,
    toast_open: Signal<bool>,
    show_toast: Rc<dyn Fn()>,
    toasts: ToastQueue,
    upload: Signal<f64>,
    advance_upload: Rc<dyn Fn()>,
}

impl App {
    fn new() -> Self {
        install_snippet_copy();
        let dialog_open = signal(false);
        let open_dialog = {
            let dialog_open = dialog_open.clone();
            Rc::new(move || dialog_open.set(true)) as Rc<dyn Fn()>
        };
        let terms_open = signal(false);
        let open_terms = {
            let terms_open = terms_open.clone();
            Rc::new(move || terms_open.set(true)) as Rc<dyn Fn()>
        };
        let close_dialog = {
            let dialog_open = dialog_open.clone();
            Rc::new(move || dialog_open.set(false)) as Rc<dyn Fn()>
        };
        let (signing_in, sign_in_error) = (signal(false), signal(String::new()));
        // Pretends to ask a server that knows nobody.
        let sign_in = {
            let (pending, error) = (signing_in.clone(), sign_in_error.clone());
            Rc::new(move |_| {
                error.set(String::new());
                pending.set(true);
                let (pending, error) = (pending.clone(), error.clone());
                after(1200, move || {
                    pending.set(false);
                    error.set("No account matches that email and password.".to_owned());
                });
            }) as Rc<dyn Fn(Credentials)>
        };
        let bills = signal(bills());
        let pay_bills = {
            let bills = bills.clone();
            Rc::new(move |ids: Vec<String>| {
                bills.update(|bills| {
                    for bill in bills.iter_mut().filter(|bill| ids.contains(&bill.id)) {
                        bill.status = Status::Paid;
                    }
                });
            }) as data_table::OnInvoices
        };
        let delete_bills = {
            let bills = bills.clone();
            Rc::new(move |ids: Vec<String>| bills.update(|bills| bills.retain(|bill| !ids.contains(&bill.id)))) as data_table::OnInvoices
        };
        let profile = signal(Profile {
            name: "Ines Moreau".into(),
            email: "ines@example.com".into(),
            about: "I keep the books at a small studio.".into(),
            language: "en".into(),
            time_zone: "Europe/Paris".into(),
            week_start: "monday".into(),
            mentions: true,
            comments: true,
            summary: false,
        });
        let saving_profile = signal(false);
        // Pretends to ask a server that says yes.
        let save_profile = {
            let (saved, pending) = (profile.clone(), saving_profile.clone());
            Rc::new(move |new: Profile| {
                pending.set(true);
                let (saved, pending) = (saved.clone(), pending.clone());
                after(700, move || {
                    saved.set(new);
                    pending.set(false);
                });
            }) as Rc<dyn Fn(Profile)>
        };
        let noop = Rc::new(|| {}) as Rc<dyn Fn()>;
        let toast_open = signal(false);
        let show_toast = {
            let toast_open = toast_open.clone();
            Rc::new(move || toast_open.set(true)) as Rc<dyn Fn()>
        };
        let upload = signal(40.0);
        let advance_upload = {
            let upload = upload.clone();
            Rc::new(move || {
                let next = upload.get() + 20.0;
                upload.set(if next > 100.0 { 0.0 } else { next });
            }) as Rc<dyn Fn()>
        };
        let deploy = signal(0);
        let advance_deploy = {
            let deploy = deploy.clone();
            Rc::new(move || deploy.update(|step| *step = (*step + 1) % DEPLOY.len())) as Rc<dyn Fn()>
        };
        Self {
            route: current_path(),
            menu_open: signal(false),
            file: signal("html".to_owned()),
            dialog_open,
            open_dialog,
            terms_open,
            open_terms,
            sheet_open: signal(false),
            sheet_start_open: signal(false),
            sheet_bottom_open: signal(false),
            filters_open: signal(false),
            customer: signal(String::new()),
            overdue_only: signal(false),
            saving: signal(false),
            saves: signal(0),
            signing_in,
            sign_in_error,
            sign_in,
            bills,
            pay_bills,
            delete_bills,
            profile,
            saving_profile,
            save_profile,
            close_dialog,
            noop,
            email: signal(String::new()),
            bio: signal(String::new()),
            tos: signal(false),
            alerts: signal(true),
            plan: signal("pro".to_owned()),
            framework: signal("fusor".to_owned()),
            reviewer: signal("ada".to_owned()),
            shipping: signal("standard".to_owned()),
            tab: signal("account".to_owned()),
            sort: signal(Sort::ascending("customer")),
            picked: signal(vec!["Copper & Pine"]),
            deploy,
            advance_deploy,
            customer_filter: signal(String::new()),
            customer_page: signal(1),
            order_page: signal(6),
            faq_open: signal(true),
            toast_open,
            show_toast,
            toasts: ToastQueue::new(),
            upload,
            advance_upload,
        }
    }

    fn email_error(&self) -> Derived<String> {
        let email = self.email.clone();
        derived(move || {
            let email = email.get();
            if email.is_empty() || email.contains('@') {
                String::new()
            } else {
                "Include an @ in the address".into()
            }
        })
    }

    fn invoices(&self) -> Vec<Invoice> {
        let sort = self.sort.get();
        let mut rows = INVOICES.to_vec();
        rows.sort_by(|a, b| {
            sort.apply(match sort.column {
                "amount" => a.cents.cmp(&b.cents),
                _ => a.customer.cmp(b.customer),
            })
        });
        rows
    }

    fn is_picked(&self, customer: &str) -> bool {
        self.picked.get().contains(&customer)
    }

    fn pick(&self, customer: &'static str) {
        self.picked.update(|picked| match picked.iter().position(|one| *one == customer) {
            Some(index) => {
                picked.remove(index);
            }
            None => picked.push(customer),
        });
    }

    fn deploy_text(&self, column: usize) -> Derived<String> {
        let deploy = self.deploy.clone();
        derived(move || DEPLOY[deploy.get()][column].to_owned())
    }

    fn deploy_variant(&self) -> Derived<String> {
        self.deploy_text(0)
    }

    fn deploy_status(&self) -> String {
        self.deploy_text(1).get()
    }

    fn deploy_title(&self) -> Derived<String> {
        self.deploy_text(2)
    }

    fn deploy_note(&self) -> Derived<String> {
        self.deploy_text(3)
    }

    fn customer_total(&self) -> Derived<usize> {
        let filter = self.customer_filter.clone();
        derived(move || matching_customers(&filter.get()).len())
    }

    fn customers_on_page(&self) -> Vec<&'static str> {
        let customers = matching_customers(&self.customer_filter.get());
        customers[page_range(self.customer_page.get(), 4, customers.len())].to_vec()
    }

    fn frameworks(&self) -> Vec<(&'static str, &'static str)> {
        FRAMEWORKS.to_vec()
    }

    /// Pretends that saving takes two seconds, for the Button demo.
    fn save(&self, event: &web_sys::Event) {
        event.prevent_default();
        self.saves.update(|saves| *saves += 1);
        self.saving.set(true);
        let saving = self.saving.clone();
        after(2000, move || saving.set(false));
    }

    fn push_toast_info(&self) {
        self.toasts.info("Update available", "Version 0.9.2 is ready to install.");
    }

    fn push_toast_success(&self) {
        self.toasts.success("Changes saved", "Your profile is up to date.");
    }

    fn push_toast_warning(&self) {
        self.toasts.warning("Storage almost full", "You have used 90% of your space.");
    }

    fn push_toast_danger(&self) {
        self.toasts.danger("Upload failed", "Check your connection and try again.");
    }

    fn toggle_menu(&self) {
        self.menu_open.update(|open| *open = !*open);
    }

    fn nav_current(&self, page: &str) -> Option<&'static str> {
        (self.route.strip_prefix("/docs/") == Some(page)).then_some("page")
    }
}

/// What the Data Table demo starts with.
fn bills() -> Vec<data_table::Invoice> {
    use Status::{Draft, Overdue, Paid, Sent};
    [
        ("INV-1048", "Atlas Cycles", "2026-12-30", "2027-01-29", 184_000, Sent),
        ("INV-1047", "Copper & Pine", "2026-12-28", "2027-01-27", 47_500, Draft),
        ("INV-1046", "Juniper Books", "2026-12-22", "2027-01-21", 92_000, Paid),
        ("INV-1045", "Harbor Ceramics", "2026-12-18", "2027-01-17", 326_000, Sent),
        ("INV-1044", "Morrow Coffee", "2026-12-15", "2027-01-14", 91_025, Paid),
        ("INV-1043", "Field Notes Press", "2026-12-11", "2027-01-10", 158_000, Sent),
        ("INV-1042", "Lantern Theatre", "2026-12-04", "2026-12-28", 240_000, Overdue),
        ("INV-1041", "Atlas Cycles", "2026-12-02", "2027-01-01", 64_000, Overdue),
        ("INV-1040", "Oak Street Clinic", "2026-11-30", "2026-12-30", 412_000, Paid),
        ("INV-1039", "Tidewater Supply", "2026-11-24", "2026-12-24", 78_050, Overdue),
        ("INV-1038", "Juniper Books", "2026-11-20", "2026-12-20", 92_000, Paid),
        ("INV-1037", "Copper & Pine", "2026-11-17", "2026-12-17", 130_500, Paid),
    ]
    .map(|(id, customer, issued, due, cents, status)| data_table::Invoice {
        id: id.into(),
        customer: customer.into(),
        issued: issued.into(),
        due: due.into(),
        cents,
        status,
    })
    .into()
}

fn after(delay: i32, action: impl FnOnce() + 'static) {
    if let Some(window) = web_sys::window() {
        let action = Closure::once_into_js(action);
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(action.unchecked_ref(), delay);
    }
}

fn matching_customers(filter: &str) -> Vec<&'static str> {
    let filter = filter.trim().to_lowercase();
    CUSTOMERS.into_iter().filter(|name| name.to_lowercase().contains(&filter)).collect()
}

/// Copies the code beside any `data-snippet-copy` button.
fn install_snippet_copy() {
    let Some(document) = web_sys::window().and_then(|window| window.document()) else {
        return;
    };
    let closure = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
        let _ = copy_snippet(&event);
    });
    let _ = document
        .add_event_listener_with_callback("click", closure.as_ref().unchecked_ref());
    closure.forget();
}

fn copy_snippet(event: &web_sys::Event) -> Option<()> {
    let target = event.target()?.dyn_into::<Element>().ok()?;
    let button = target.closest("[data-snippet-copy]").ok()??;
    let wrap = button.closest(".code-wrap, .command").ok()??;
    let text = wrap.query_selector("pre, code").ok()??.text_content()?;
    let window = web_sys::window()?;
    let copied = Closure::once(move |_: JsValue| {
        show_copied(&button, true);
        let reset = Closure::once_into_js(move || show_copied(&button, false));
        if let Some(window) = web_sys::window() {
            let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
                reset.unchecked_ref(),
                1600,
            );
        }
    });
    // Runs only when the browser accepts the write.
    let _ = window
        .navigator()
        .clipboard()
        .write_text(&text)
        .then(&copied);
    copied.forget();
    Some(())
}

fn show_copied(button: &Element, copied: bool) {
    for (selector, hidden) in [("[data-copy-idle]", copied), ("[data-copy-done]", !copied)] {
        if let Ok(Some(icon)) = button.query_selector(selector) {
            let _ = icon.toggle_attribute_with_force("hidden", hidden);
        }
    }
    if let Some(status) = button
        .owner_document()
        .and_then(|document| document.get_element_by_id("copy-status"))
    {
        status.set_text_content(Some(if copied { "Copied" } else { "" }));
    }
}

fn current_path() -> String {
    let raw = web_sys::window()
        .and_then(|window| window.location().pathname().ok())
        .unwrap_or_else(|| "/".to_owned());
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "/index.html" {
        return "/".to_owned();
    }
    let without_slash = trimmed.trim_end_matches('/');
    if without_slash.is_empty() {
        "/".to_owned()
    } else {
        without_slash.to_owned()
    }
}

fusor::template!("web/index.html");
