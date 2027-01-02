//! Popover copied by `tesso add popover`.
//!
//! A button that opens a small panel with any content, such as filters or a
//! short form. `label` is the button's text and the name of the panel. For a
//! button that shows a symbol, set `trigger` to the symbol; `label` then stays
//! as the accessible name. `side` is `bottom` (default), `top`, `start`, or
//! `end`, and `align` is `start` (default), `center`, or `end`. `class` adds
//! your own classes to the element around the button and the panel.
//!
//! `open` is optional. Pass a `Signal<bool>` to open and close the panel from
//! the app. It also follows the panel.
//!
//! The panel is a native popover, so the browser puts it above the page and
//! closes it on Escape or a press outside. Opened from the keyboard or by the
//! app, focus goes to the first control in the panel. Opened with a pointer, it
//! stays on the button, unless something in the panel has `autofocus`. CSS
//! anchor positioning places the panel, and browsers without it show the panel
//! in the middle of the window.
//!
//! Fusor has no element ref, so the panel is found by its id.

use std::cell::Cell;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct PopoverInputs {
    pub label: &'static str,
    #[input(default = "")]
    pub trigger: &'static str,
    #[input(default = signal(false))]
    pub open: Signal<bool>,
    #[input(default = "secondary")]
    pub variant: &'static str,
    #[input(default = "md")]
    pub size: &'static str,
    #[input(default = "bottom")]
    pub side: &'static str,
    #[input(default = "start")]
    pub align: &'static str,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Popover {
    label: &'static str,
    trigger: &'static str,
    open: Signal<bool>,
    variant: &'static str,
    size: &'static str,
    side: &'static str,
    align: &'static str,
    disabled: Live<bool>,
    class: &'static str,
    id: String,
    /// Whether a pointer pressed the button, as opposed to a key.
    by_pointer: Cell<bool>,
    _effect: fusor::CleanupEffect,
}

impl fusor::FromInputs for Popover {
    type Inputs = PopoverInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: Self::Inputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let id = next_id();
        let (open, panel) = (inputs.open.clone(), id.clone());
        let effect = fusor::effect_with_cleanup(move || {
            let show = open.get();
            if find(&panel).is_some() {
                sync(&panel, show);
            } else if show {
                // The panel is on the page by the next turn.
                let (open, panel) = (open.clone(), panel.clone());
                defer(move || sync(&panel, open.get()));
            }
        });
        Ok(Self {
            label: inputs.label,
            trigger: inputs.trigger,
            open: inputs.open,
            variant: inputs.variant,
            size: inputs.size,
            side: inputs.side,
            align: inputs.align,
            disabled: inputs.disabled,
            class: inputs.class,
            id,
            by_pointer: Cell::new(false),
            _effect: effect,
        })
    }
}

impl Popover {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-popover");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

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
        format!("position-anchor: --{}; position-area: {}", self.id, area(self.side, self.align))
    }

    /// Safari does not focus a pressed button, and the browser gives focus back
    /// to whatever had it when the panel opened. This runs before it opens.
    fn on_click(&self, event: &web_sys::Event) {
        if let Some(trigger) = find(&self.trigger_id()) {
            let _ = trigger.focus();
        }
        // A key press clicks the button too, with no click count.
        self.by_pointer.set(event.dyn_ref::<web_sys::UiEvent>().is_some_and(|event| event.detail() > 0));
    }

    fn on_toggle(&self) {
        let Some(panel) = find(&self.id) else {
            return;
        };
        let open = is_open(&panel);
        self.open.set(open);
        let by_pointer = self.by_pointer.replace(false);
        let inside = panel.matches(":focus-within").unwrap_or(false);
        if open && !by_pointer && !inside {
            focus_first(&panel);
        } else if !open && (inside || no_control_focused()) {
            // A press on something else that takes focus keeps it.
            if let Some(trigger) = find(&self.trigger_id()) {
                let _ = trigger.focus();
            }
        }
    }
}

/// The `position-area` for a side and an alignment.
fn area(side: &str, align: &str) -> String {
    let (side, across) = match side {
        "top" => ("block-start", "inline"),
        "start" => ("inline-start", "block"),
        "end" => ("inline-end", "block"),
        _ => ("block-end", "inline"),
    };
    match align {
        "center" => format!("{side} span-all"),
        "end" => format!("{side} span-{across}-start"),
        _ => format!("{side} span-{across}-end"),
    }
}

/// `None` outside a browser, where `web_sys::window` panics.
fn browser_window() -> Option<web_sys::Window> {
    if cfg!(target_arch = "wasm32") { web_sys::window() } else { None }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    browser_window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

fn is_open(panel: &web_sys::HtmlElement) -> bool {
    panel.matches(":popover-open").unwrap_or(false)
}

fn sync(id: &str, open: bool) {
    let Some(panel) = find(id) else {
        return;
    };
    if open != is_open(&panel) {
        let _ = if open { panel.show_popover() } else { panel.hide_popover() };
    }
}

/// A press can focus the `<body>`, or a `<main tabindex="-1">`. Neither is a control.
fn no_control_focused() -> bool {
    let active = browser_window().and_then(|window| window.document()).and_then(|document| document.active_element());
    active.and_then(|element| element.dyn_into::<web_sys::HtmlElement>().ok()).is_none_or(|element| element.tab_index() < 0)
}

/// Focuses the first control that takes focus. A hidden one does not.
fn focus_first(panel: &web_sys::HtmlElement) {
    let controls = ":is(a[href], button, input, select, textarea, [tabindex]):not(:disabled, [tabindex=\"-1\"])";
    let Ok(nodes) = panel.query_selector_all(controls) else {
        return;
    };
    for index in 0..nodes.length() {
        let Some(control) = nodes.item(index).and_then(|node| node.dyn_into::<web_sys::HtmlElement>().ok()) else {
            continue;
        };
        let _ = control.focus();
        if control.matches(":focus").unwrap_or(false) {
            return;
        }
    }
}

fn defer(action: impl FnOnce() + 'static) {
    if let Some(window) = browser_window() {
        let callback = Closure::once_into_js(action);
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(callback.unchecked_ref(), 0);
    }
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-popover-{id}")
}

fusor::template!("web/components/popover.html");

#[cfg(test)]
mod tests {
    use super::area;

    #[test]
    fn the_panel_lines_up_with_the_edge_it_is_told_to() {
        assert_eq!(area("bottom", "start"), "block-end span-inline-end");
        assert_eq!(area("bottom", "end"), "block-end span-inline-start");
        assert_eq!(area("top", "center"), "block-start span-all");
        assert_eq!(area("start", "start"), "inline-start span-block-end");
        assert_eq!(area("end", "end"), "inline-end span-block-start");
    }

    #[test]
    fn an_unknown_side_or_alignment_is_the_default() {
        assert_eq!(area("left", "middle"), area("bottom", "start"));
    }
}
