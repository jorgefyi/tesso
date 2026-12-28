//! TabList copied by `tesso add tabs`.
//!
//! `role="tablist"` container for Tab children. `label` names the list.
//! Arrow Left and Arrow Right move to the previous or next enabled tab and
//! select it, wrapping at the ends; Home and End jump to the first and last.
//! `class` adds your own classes to the list.
//!
//! Fusor has no element ref, so the handler finds the tabs from the event
//! target's closest `[role="tablist"]`.

use fusor::prelude::*;
use wasm_bindgen::JsCast;

#[derive(FromInputs)]
pub struct TabList {
    #[input]
    label: &'static str,
    #[input(default = "")]
    class: &'static str,
}

impl TabList {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-tab-list");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn on_keydown(&self, event: &web_sys::Event) {
        let Some(key_event) = event.dyn_ref::<web_sys::KeyboardEvent>() else {
            return;
        };
        // Alt+Left, Ctrl+Home, and the like belong to the browser.
        if key_event.ctrl_key() || key_event.alt_key() || key_event.meta_key() {
            return;
        }
        let Some(target) = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::Element>().ok())
        else {
            return;
        };
        let Ok(Some(list)) = target.closest("[role=\"tablist\"]") else {
            return;
        };
        let Ok(nodes) = list.query_selector_all(":scope > [role=\"tab\"]:not(:disabled)") else {
            return;
        };
        let tabs: Vec<web_sys::HtmlElement> = (0..nodes.length())
            .filter_map(|index| nodes.item(index))
            .filter_map(|node| node.dyn_into().ok())
            .collect();
        let target: &web_sys::Node = target.as_ref();
        let Some(current) = tabs.iter().position(|tab| {
            let tab: &web_sys::Node = tab.as_ref();
            tab.contains(Some(target))
        }) else {
            return;
        };
        let Some(next) = next_index(&key_event.key(), current, tabs.len()) else {
            return;
        };
        event.prevent_default();
        let _ = tabs[next].focus();
        tabs[next].click();
    }
}

fn next_index(key: &str, current: usize, count: usize) -> Option<usize> {
    match key {
        "ArrowRight" => Some((current + 1) % count),
        "ArrowLeft" => Some((current + count - 1) % count),
        "Home" => Some(0),
        "End" => Some(count - 1),
        _ => None,
    }
}

fusor::template!("web/components/tab_list.html");
