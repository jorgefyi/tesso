//! Menu copied by `tesso add menu`.
//!
//! A button that opens a list of MenuItem children. `label` is the button's
//! text and the name of the menu. For a button that shows a symbol, set
//! `trigger` to the symbol; `label` then stays as the accessible name.
//!
//! The list is a native popover, so the browser puts it above the page, closes
//! it on Escape or a press outside, and gives focus back to the button. This
//! module adds the keys a menu needs. CSS anchor positioning places the list,
//! and browsers without it show the list in the middle of the window.
//!
//! Fusor has no element ref, so the list is found by its id.

use std::cell::Cell;

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Menu {
    #[input]
    label: &'static str,
    #[input(default = "")]
    trigger: &'static str,
    #[input(default = "secondary")]
    variant: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input(default = "start")]
    align: &'static str,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[local(init = next_id())]
    id: String,
    #[local(init = signal(false))]
    open: Signal<bool>,
    /// Arrow Up on the button opens the menu at its last item.
    #[local(init = Cell::new(false))]
    from_end: Cell<bool>,
}

impl Menu {
    fn trigger_text(&self) -> &'static str {
        if self.trigger.is_empty() { self.label } else { self.trigger }
    }

    fn trigger_id(&self) -> String {
        format!("{}-trigger", self.id)
    }

    fn aria_expanded(&self) -> &'static str {
        if self.open.get() { "true" } else { "false" }
    }

    fn anchor(&self) -> String {
        format!("anchor-name: --{}", self.id)
    }

    fn position(&self) -> String {
        format!("position-anchor: --{}", self.id)
    }

    /// Safari does not focus a pressed button, and the browser gives focus back
    /// to whatever had it when the list opened. This runs before it opens.
    fn on_click(&self) {
        if let Some(trigger) = find(&self.trigger_id()) {
            let _ = trigger.focus();
        }
    }

    fn list(&self) -> Option<web_sys::HtmlElement> {
        find(&self.id)
    }

    fn items(&self) -> Vec<web_sys::HtmlElement> {
        let Some(nodes) = self
            .list()
            .and_then(|list| list.query_selector_all("[role=\"menuitem\"]:not(:disabled)").ok())
        else {
            return Vec::new();
        };
        (0..nodes.length())
            .filter_map(|index| nodes.item(index))
            .filter_map(|node| node.dyn_into().ok())
            .collect()
    }

    fn on_toggle(&self) {
        let open = self.list().is_some_and(|list| is_open(&list));
        self.open.set(open);
        let from_end = self.from_end.replace(false);
        if open {
            let items = self.items();
            if let Some(item) = if from_end { items.last() } else { items.first() } {
                let _ = item.focus();
            }
        }
    }

    fn on_keydown(&self, event: &web_sys::Event) {
        let Some(key_event) = event.dyn_ref::<web_sys::KeyboardEvent>() else {
            return;
        };
        // Alt+Left, Ctrl+Home, and the like belong to the browser.
        if key_event.ctrl_key() || key_event.alt_key() || key_event.meta_key() {
            return;
        }
        let Some(list) = self.list() else {
            return;
        };
        let key = key_event.key();
        if !is_open(&list) {
            if key == "ArrowDown" || key == "ArrowUp" {
                event.prevent_default();
                self.from_end.set(key == "ArrowUp");
                let _ = list.show_popover();
            }
            return;
        }
        if key == "Tab" {
            // Focus goes back to the button first, so Tab continues from there.
            let _ = list.hide_popover();
            return;
        }
        let items = self.items();
        let current = items.iter().position(|item| item.matches(":focus").unwrap_or(false));
        let labels = items.iter().map(|item| item.text_content().unwrap_or_default());
        let Some(next) = next_index(&key, current, &labels.collect::<Vec<_>>()) else {
            return;
        };
        event.prevent_default();
        let _ = items[next].focus();
    }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    web_sys::window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

fn is_open(list: &web_sys::HtmlElement) -> bool {
    list.matches(":popover-open").unwrap_or(false)
}

/// Where a key moves focus. A letter goes to the next item that starts with it.
fn next_index(key: &str, current: Option<usize>, labels: &[String]) -> Option<usize> {
    let count = labels.len();
    if count == 0 {
        return None;
    }
    match key {
        "ArrowDown" => Some(current.map_or(0, |index| (index + 1) % count)),
        "ArrowUp" => Some(current.map_or(count - 1, |index| (index + count - 1) % count)),
        "Home" => Some(0),
        "End" => Some(count - 1),
        " " => None,
        _ if key.chars().count() == 1 => {
            let typed = key.to_lowercase();
            let from = current.map_or(0, |index| index + 1);
            (0..count)
                .map(|step| (from + step) % count)
                .find(|&index| labels[index].trim_start().to_lowercase().starts_with(&typed))
        }
        _ => None,
    }
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    NEXT.with(|next| {
        let id = next.get();
        next.set(id + 1);
        format!("tesso-menu-{id}")
    })
}

fusor::template!("web/components/menu.html");
