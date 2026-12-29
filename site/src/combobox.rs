//! Combobox copied by `tesso add combobox`.
//!
//! A text input that filters a list of ComboboxOption children. `value` is a
//! `Signal<String>` holding the chosen option's `value`, and the input shows
//! that option's label. Typing only filters. Leaving without choosing, or
//! pressing Escape, puts the chosen label back.
//!
//! Set `name` to submit the value with a native form. `query` is the input's
//! text; pass your own signal to load options while the user types. `size` is
//! `sm`, `md` (default), or `lg`. Put it in a Field for a label and an error
//! message, or pair it with Label via matching `id` / `for_id`. Set
//! `clearable` for a button that empties `value`.
//!
//! Focus stays in the input, and `aria-activedescendant` names the highlighted
//! option. The list is a native popover, so nothing can clip it. CSS anchor
//! positioning places it, and browsers without it show the list in the middle
//! of the window. Fusor has no element ref, so elements are found by id.

use std::cell::{Cell, RefCell};
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::control::{ControlAttrs, filled};
use crate::live::Live;

/// Long enough that typing on does not announce every letter.
const STATUS_DELAY: i32 = 300;

/// What a Combobox shares with its options.
#[derive(Clone)]
pub(crate) struct ComboboxContext {
    pub value: Signal<String>,
    pub query: Signal<String>,
    /// True once the user types, so opening the list shows every option.
    pub filtering: Signal<bool>,
    pub active_id: Signal<String>,
    /// True from a key press until the mouse moves. Scrolling the list under a
    /// resting mouse must not move the highlight.
    pub by_key: Rc<Cell<bool>>,
    /// Takes the option's value and label.
    pub select: Rc<dyn Fn(String, String)>,
    /// Checks again whether the list is empty.
    pub recount: Rc<dyn Fn()>,
}

impl ContextKey for ComboboxContext {
    type Value = ComboboxContext;
}

#[derive(fusor::Inputs)]
pub struct ComboboxInputs {
    pub value: Signal<String>,
    #[input(default = signal(String::new()))]
    pub query: Signal<String>,
    #[input(default = "")]
    pub placeholder: &'static str,
    #[input(default = "md")]
    pub size: &'static str,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    /// Shows a button that empties `value`.
    #[input(default = false)]
    pub clearable: bool,
    #[input(default = "No matches")]
    pub empty_text: &'static str,
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Combobox {
    attrs: ControlAttrs,
    value: Signal<String>,
    query: Signal<String>,
    placeholder: &'static str,
    size: &'static str,
    disabled: Live<bool>,
    name: &'static str,
    clearable: bool,
    empty_text: &'static str,
    class: &'static str,
    /// What screen readers hear. Empty while the list has options.
    status: Signal<String>,
    by_key: Rc<Cell<bool>>,
    popup: Popup,
    _sync: Effect,
    _announce: Effect,
}

impl fusor::FromInputs for Combobox {
    type Inputs = ComboboxInputs;
    type Error = String;

    fn from_inputs(inputs: ComboboxInputs, owner: OwnerHandle) -> Result<Self, String> {
        let popup = Popup {
            id: next_id(),
            value: inputs.value.clone(),
            query: inputs.query.clone(),
            filtering: signal(false),
            active_id: signal(String::new()),
            open: signal(false),
            selected_label: Rc::new(RefCell::new(None)),
        };
        let by_key = Rc::new(Cell::new(false));
        let select = {
            let popup = popup.clone();
            Rc::new(move |value, label| popup.select(value, label))
        };
        let status = signal(String::new());
        let recount: Rc<dyn Fn()> = {
            let popup = popup.clone();
            let status = status.clone();
            let generation = Rc::new(Cell::new(0_u32));
            Rc::new(move || {
                let token = generation.get().wrapping_add(1);
                generation.set(token);
                let (popup, status, generation) = (popup.clone(), status.clone(), Rc::clone(&generation));
                timeout(STATUS_DELAY, move || {
                    if generation.get() == token {
                        let empty = popup.open.get_untracked() && !popup.shows_options();
                        status.set(if empty { inputs.empty_text.to_owned() } else { String::new() });
                    }
                });
            })
        };
        owner
            .provide::<ComboboxContext>(ComboboxContext {
                value: inputs.value.clone(),
                query: inputs.query.clone(),
                filtering: popup.filtering.clone(),
                active_id: popup.active_id.clone(),
                by_key: Rc::clone(&by_key),
                select,
                recount: Rc::clone(&recount),
            })
            .map_err(|error| error.to_string())?;
        // The options are on the page by the next turn.
        let sync = effect({
            let popup = popup.clone();
            move || {
                popup.value.get();
                let popup = popup.clone();
                timeout(0, move || {
                    if popup.filtering.get_untracked() {
                        // The text stays, but the label may be filtered out later.
                        popup.find_label_for_value(&popup.value.get_untracked());
                    } else {
                        popup.restore_query();
                    }
                });
            }
        });
        let announce = effect({
            let popup = popup.clone();
            move || {
                popup.open.get();
                popup.query.get();
                recount();
            }
        });
        Ok(Self {
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            value: inputs.value,
            query: inputs.query,
            placeholder: inputs.placeholder,
            size: inputs.size,
            disabled: inputs.disabled,
            name: inputs.name,
            clearable: inputs.clearable,
            empty_text: inputs.empty_text,
            class: inputs.class,
            status,
            by_key,
            popup,
            _sync: sync,
            _announce: announce,
        })
    }
}

impl Combobox {
    fn classes(&self) -> String {
        let mut classes = String::from("tesso-combobox");
        match self.size {
            "sm" => classes.push_str(" tesso-combobox-sm"),
            "lg" => classes.push_str(" tesso-combobox-lg"),
            _ => classes.push_str(" tesso-combobox-md"),
        }
        if self.attrs.invalid() {
            classes.push_str(" tesso-combobox-invalid");
        }
        if self.clearable {
            classes.push_str(" tesso-combobox-clearable");
        }
        if !self.class.is_empty() {
            classes.push(' ');
            classes.push_str(self.class);
        }
        classes
    }

    fn root_id(&self) -> &str {
        &self.popup.id
    }

    fn popover_id(&self) -> String {
        self.popup.popover_id()
    }

    fn listbox_id(&self) -> String {
        self.popup.listbox_id()
    }

    fn hidden_name(&self) -> Option<&'static str> {
        filled(self.name)
    }

    fn anchor(&self) -> String {
        format!("anchor-name: --{}", self.popup.id)
    }

    fn position(&self) -> String {
        format!("position-anchor: --{}", self.popup.id)
    }

    fn can_clear(&self) -> bool {
        self.clearable && !self.value.get().is_empty() && !self.disabled.get()
    }

    /// An option whose value is empty still shows its label.
    fn clear(&self) {
        self.popup.select(String::new(), String::new());
    }

    fn aria_expanded(&self) -> &'static str {
        if self.popup.open.get() { "true" } else { "false" }
    }

    fn active_descendant(&self) -> Option<String> {
        let active = self.popup.active_id.get();
        (self.popup.open.get() && !active.is_empty()).then_some(active)
    }

    fn on_input(&self, event: &web_sys::Event) {
        let Some(input) = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::HtmlInputElement>().ok())
        else {
            return;
        };
        batch(|| {
            self.query.set(input.value());
            self.popup.filtering.set(true);
            self.popup.active_id.set(String::new());
        });
        self.popup.show();
    }

    fn on_input_click(&self) {
        self.popup.open_all();
    }

    /// Pressing the list or the Clear button must not take focus from the input.
    fn keep_focus(&self, event: &web_sys::Event) {
        event.prevent_default();
    }

    /// The first move after a key press highlights the option under the mouse,
    /// which the option itself ignored when the mouse entered it.
    fn on_mousemove(&self, event: &web_sys::Event) {
        if !self.by_key.replace(false) {
            return;
        }
        let option = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::Element>().ok())
            .and_then(|target| {
                target.closest("[role=\"option\"]:not([aria-disabled=\"true\"])").ok().flatten()
            });
        if let Some(option) = option {
            self.popup.active_id.set(option.id());
        }
    }

    fn on_focusout(&self, event: &web_sys::Event) {
        let next = event
            .dyn_ref::<web_sys::FocusEvent>()
            .and_then(|event| event.related_target())
            .and_then(|target| target.dyn_into::<web_sys::Node>().ok());
        let inside = next.is_some_and(|next| {
            find(&self.popup.id).is_some_and(|root| root.contains(Some(&next)))
        });
        if !inside {
            self.popup.dismiss();
        }
    }

    fn on_keydown(&self, event: &web_sys::Event) {
        let Some(key_event) = event.dyn_ref::<web_sys::KeyboardEvent>() else {
            return;
        };
        self.by_key.set(true);
        // Shortcuts belong to the browser, and an input method uses these keys too.
        if key_event.ctrl_key()
            || key_event.alt_key()
            || key_event.meta_key()
            || key_event.is_composing()
        {
            return;
        }
        let popup = &self.popup;
        let key = key_event.key();
        let open = popup.open.get_untracked();
        match key.as_str() {
            "ArrowDown" | "ArrowUp" => {
                event.prevent_default();
                if !open {
                    popup.open_all();
                }
                let options = popup.options();
                let current = popup.active_index(&options);
                if let Some(next) = next_option_index(&key, current, options.len()) {
                    popup.active_id.set(options[next].id());
                    reveal(&options[next]);
                }
            }
            "Enter" if open => {
                let options = popup.options();
                if let Some(index) = popup.active_index(&options) {
                    event.prevent_default();
                    options[index].click();
                }
            }
            // Only while open, so the next Escape can close a Dialog around it.
            "Escape" if open => {
                event.prevent_default();
                event.stop_propagation();
                popup.dismiss();
            }
            "Tab" if open => popup.dismiss(),
            // Home and End move the caret in the input.
            _ => {}
        }
    }
}

/// The list and the state that callbacks outside the component also need.
#[derive(Clone)]
struct Popup {
    id: String,
    value: Signal<String>,
    query: Signal<String>,
    filtering: Signal<bool>,
    active_id: Signal<String>,
    open: Signal<bool>,
    /// The last chosen value and its label, for when its option is filtered out.
    selected_label: Rc<RefCell<Option<(String, String)>>>,
}

impl Popup {
    fn popover_id(&self) -> String {
        format!("{}-popover", self.id)
    }

    fn listbox_id(&self) -> String {
        format!("{}-listbox", self.id)
    }

    fn show(&self) {
        if self.open.get_untracked() {
            return;
        }
        if let Some(popover) = find(&self.popover_id()) {
            let _ = popover.show_popover();
            self.open.set(true);
        }
    }

    /// Opens with every option showing, whatever the input says.
    fn open_all(&self) {
        if self.open.get_untracked() {
            return;
        }
        self.filtering.set(false);
        self.active_id.set(String::new());
        self.show();
    }

    fn close(&self) {
        if let Some(popover) = find(&self.popover_id()) {
            // It throws when the list is already closed.
            let _ = popover.hide_popover();
        }
        batch(|| {
            self.open.set(false);
            self.filtering.set(false);
            self.active_id.set(String::new());
        });
    }

    /// Closes without choosing.
    fn dismiss(&self) {
        self.close();
        self.restore_query();
    }

    fn select(&self, value: String, label: String) {
        self.close();
        *self.selected_label.borrow_mut() = Some((value.clone(), label.clone()));
        batch(|| {
            self.value.set(value);
            self.query.set(label);
        });
        let input = find(&self.id)
            .and_then(|root| root.query_selector("[role=\"combobox\"]").ok().flatten())
            .and_then(|input| input.dyn_into::<web_sys::HtmlElement>().ok());
        if let Some(input) = input {
            let _ = input.focus();
        }
    }

    /// The label of the option on the page with this value. Remembers what it finds.
    fn find_label_for_value(&self, value: &str) -> Option<String> {
        let listbox = find(&self.listbox_id())?;
        let label = elements(&listbox, "[role=\"option\"][data-value]")
            .into_iter()
            .find(|option| option.get_attribute("data-value").as_deref() == Some(value))
            .and_then(|option| option.get_attribute("data-label").or_else(|| option.text_content()))?;
        *self.selected_label.borrow_mut() = Some((value.to_owned(), label.clone()));
        Some(label)
    }

    /// Shows the chosen option's label. An option that is no longer on the page
    /// keeps its last known label, and a value never seen shows as itself.
    fn restore_query(&self) {
        if find(&self.listbox_id()).is_none() {
            return;
        }
        let value = self.value.get_untracked();
        let found = self.find_label_for_value(&value);
        let label = label_to_show(found, self.selected_label.borrow().as_ref(), &value);
        self.query.set(label);
    }

    /// The options the keyboard can reach, in page order.
    fn options(&self) -> Vec<web_sys::HtmlElement> {
        find(&self.listbox_id()).map_or_else(Vec::new, |listbox| {
            elements(
                &listbox,
                "[role=\"option\"]:not([aria-disabled=\"true\"]):not([hidden])",
            )
        })
    }

    /// Whether the list shows any option, disabled ones too.
    fn shows_options(&self) -> bool {
        find(&self.listbox_id())
            .is_some_and(|listbox| !elements(&listbox, "[role=\"option\"]:not([hidden])").is_empty())
    }

    fn active_index(&self, options: &[web_sys::HtmlElement]) -> Option<usize> {
        let active = self.active_id.get_untracked();
        options.iter().position(|option| option.id() == active)
    }
}

/// The label found on the page, else the remembered one if it belongs to `value`,
/// else `value` itself.
fn label_to_show(found: Option<String>, cached: Option<&(String, String)>, value: &str) -> String {
    found
        .or_else(|| {
            cached.filter(|(cached_value, _)| cached_value == value).map(|(_, label)| label.clone())
        })
        .unwrap_or_else(|| value.to_owned())
}

/// Where a key moves the highlight, wrapping at the ends.
fn next_option_index(key: &str, current: Option<usize>, count: usize) -> Option<usize> {
    if count == 0 {
        return None;
    }
    match key {
        "ArrowDown" => Some(current.map_or(0, |index| (index + 1) % count)),
        "ArrowUp" => Some(current.map_or(count - 1, |index| (index + count - 1) % count)),
        _ => None,
    }
}

/// Whether the label contains the query, ignoring case.
pub(crate) fn matches_query(label: &str, query: &str) -> bool {
    label.to_lowercase().contains(&query.to_lowercase())
}

/// `None` outside a browser, where `web_sys::window` panics.
fn browser_window() -> Option<web_sys::Window> {
    if cfg!(target_arch = "wasm32") { web_sys::window() } else { None }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    browser_window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

fn elements(root: &web_sys::HtmlElement, selector: &str) -> Vec<web_sys::HtmlElement> {
    let Ok(nodes) = root.query_selector_all(selector) else {
        return Vec::new();
    };
    (0..nodes.length())
        .filter_map(|index| nodes.item(index))
        .filter_map(|node| node.dyn_into().ok())
        .collect()
}

/// Scrolls only as far as needed. The default would move the option to the top.
fn reveal(option: &web_sys::HtmlElement) {
    let nearest = web_sys::ScrollIntoViewOptions::new();
    nearest.set_block(web_sys::ScrollLogicalPosition::Nearest);
    option.scroll_into_view_with_scroll_into_view_options(&nearest);
}

fn timeout(delay: i32, action: impl FnOnce() + 'static) {
    if let Some(window) = browser_window() {
        let callback = Closure::once_into_js(action);
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(callback.unchecked_ref(), delay);
    }
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-combobox-{id}")
}

fusor::template!("web/components/combobox.html");

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_empty_list_has_nowhere_to_go() {
        assert_eq!(next_option_index("ArrowDown", None, 0), None);
        assert_eq!(next_option_index("ArrowUp", Some(0), 0), None);
    }

    #[test]
    fn arrows_start_at_an_end_and_wrap() {
        assert_eq!(next_option_index("ArrowDown", None, 3), Some(0));
        assert_eq!(next_option_index("ArrowDown", Some(0), 3), Some(1));
        assert_eq!(next_option_index("ArrowDown", Some(2), 3), Some(0));
        assert_eq!(next_option_index("ArrowUp", None, 3), Some(2));
        assert_eq!(next_option_index("ArrowUp", Some(2), 3), Some(1));
        assert_eq!(next_option_index("ArrowUp", Some(0), 3), Some(2));
    }

    #[test]
    fn other_keys_stay_with_the_input() {
        for key in ["Home", "End", "Enter", "a"] {
            assert_eq!(next_option_index(key, Some(1), 3), None, "{key}");
        }
    }

    #[test]
    fn a_filtered_out_option_keeps_its_label() {
        let cached = ("leptos".to_owned(), "Leptos".to_owned());
        assert_eq!(label_to_show(None, Some(&cached), "leptos"), "Leptos");
        let found = Some("Leptos 0.8".to_owned());
        assert_eq!(label_to_show(found, Some(&cached), "leptos"), "Leptos 0.8");
    }

    #[test]
    fn a_stale_label_is_ignored() {
        let cached = ("leptos".to_owned(), "Leptos".to_owned());
        assert_eq!(label_to_show(None, Some(&cached), "yew"), "yew");
        assert_eq!(label_to_show(None, Some(&cached), ""), "");
        assert_eq!(label_to_show(None, None, "yew"), "yew");
    }

    #[test]
    fn matching_ignores_case() {
        assert!(matches_query("Pineapple", "APPLE"));
        assert!(matches_query("Éclair", "éc"));
        assert!(matches_query("Apple", ""));
        assert!(!matches_query("Apple", "pear"));
    }
}
