//! Menu copied by `tesso add menu`.
//!
//! A button that opens a list of MenuItem children. `label` is the button's
//! text and the name of the menu. For a button that shows a symbol, set
//! `trigger` to the symbol; `label` then stays as the accessible name.
//! Use `live_label` for a name that changes, or that only the code knows, such as
//! "Actions for INV-1048"; it wins unless empty. `class` adds your own classes to
//! the element around the button and the list.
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
    /// Replaces `label` while it is not empty.
    #[input(default = String::new().into())]
    live_label: Live<String>,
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
    #[input(default = "")]
    class: &'static str,
    #[local(init = next_id())]
    id: String,
    #[local(init = signal(false))]
    open: Signal<bool>,
    /// Arrow Up on the button opens the menu at its last item.
    #[local(init = Cell::new(false))]
    from_end: Cell<bool>,
}

impl Menu {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-menu");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn shown_label(&self) -> String {
        let live = self.live_label.get();
        if live.is_empty() { self.label.to_owned() } else { live }
    }

    fn trigger_text(&self) -> String {
        if self.trigger.is_empty() { self.shown_label() } else { self.trigger.to_owned() }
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

/// `None` outside a browser, where `web_sys::window` panics.
fn browser_window() -> Option<web_sys::Window> {
    if cfg!(target_arch = "wasm32") { web_sys::window() } else { None }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    browser_window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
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

#[cfg(test)]
mod tests {
    use super::next_index;

    fn labels(items: &[&str]) -> Vec<String> {
        items.iter().map(|item| (*item).to_owned()).collect()
    }

    #[test]
    fn an_empty_menu_has_nowhere_to_go() {
        for key in ["ArrowDown", "ArrowUp", "Home", "End", "a"] {
            assert_eq!(next_index(key, None, &[]), None, "{key}");
        }
    }

    #[test]
    fn arrow_down_wraps() {
        let items = labels(&["Copy", "Move", "Delete"]);
        assert_eq!(next_index("ArrowDown", None, &items), Some(0));
        assert_eq!(next_index("ArrowDown", Some(0), &items), Some(1));
        assert_eq!(next_index("ArrowDown", Some(2), &items), Some(0));
    }

    #[test]
    fn arrow_up_wraps() {
        let items = labels(&["Copy", "Move", "Delete"]);
        assert_eq!(next_index("ArrowUp", None, &items), Some(2));
        assert_eq!(next_index("ArrowUp", Some(2), &items), Some(1));
        assert_eq!(next_index("ArrowUp", Some(0), &items), Some(2));
    }

    #[test]
    fn home_and_end_jump_to_the_ends() {
        let items = labels(&["Copy", "Move", "Delete"]);
        assert_eq!(next_index("Home", Some(1), &items), Some(0));
        assert_eq!(next_index("End", Some(1), &items), Some(2));
    }

    #[test]
    fn a_letter_finds_the_next_match_and_wraps() {
        // Template text can start with whitespace.
        let items = labels(&["Copy", "\n  Move", "cut", "Delete"]);
        assert_eq!(next_index("c", None, &items), Some(0));
        assert_eq!(next_index("C", Some(0), &items), Some(2));
        assert_eq!(next_index("c", Some(2), &items), Some(0));
        assert_eq!(next_index("M", Some(3), &items), Some(1));
        // The only match is the current item.
        assert_eq!(next_index("d", Some(3), &items), Some(3));
    }

    #[test]
    fn space_and_unmatched_keys_do_nothing() {
        let items = labels(&["Copy", " Move"]);
        for key in [" ", "z", "Enter", "Escape", "F1"] {
            assert_eq!(next_index(key, Some(0), &items), None, "{key}");
        }
    }
}
