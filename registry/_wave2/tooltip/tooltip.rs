//! Tooltip copied by `tesso add tooltip`.
//!
//! Wraps one control and describes it. The text shows after a short rest of
//! the pointer, or at once when the keyboard reaches the control. It stays
//! while the pointer is on the control or the text, and Escape hides it.
//! Touch has no hover, so never put anything here that people must read.
//!
//! `side` is `top` (default), `bottom`, `left`, or `right`, and the text flips
//! when there is no room there. `class` adds your own classes to the element
//! around the control.
//!
//! The text describes the control through `aria-describedby`. It is not a
//! name: a button that shows only an icon still needs its own.
//!
//! The text is a native popover, so nothing can clip it. CSS anchor positioning
//! places it, and browsers without it show it at the bottom of the window.
//! Fusor has no element ref, so elements are found by id.

use std::cell::Cell;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

const SHOW_DELAY: i32 = 400;
/// Long enough to cross the gap between the control and the text.
const HIDE_DELAY: i32 = 150;

#[derive(FromInputs)]
pub struct Tooltip {
    #[input]
    text: &'static str,
    #[input(default = "top")]
    side: &'static str,
    #[input(default = "")]
    class: &'static str,
    #[local(init = next_id())]
    id: String,
    #[local(init = false.into())]
    focused: Cell<bool>,
    #[local(init = false.into())]
    hovered: Cell<bool>,
    /// Raising it cancels any pending timeout.
    #[local(init = Rc::new(Cell::new(0)))]
    generation: Rc<Cell<u32>>,
}

impl Tooltip {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-tooltip");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn anchor(&self) -> String {
        format!("anchor-name: --{}", self.id)
    }

    fn position(&self) -> String {
        format!("position-anchor: --{}", self.id)
    }

    fn on_enter(&self, event: &web_sys::Event) {
        let touch = event
            .dyn_ref::<web_sys::PointerEvent>()
            .is_some_and(|event| event.pointer_type() == "touch");
        if touch {
            return;
        }
        self.hovered.set(true);
        self.after(SHOW_DELAY, show);
    }

    fn on_leave(&self) {
        self.hovered.set(false);
        if !self.focused.get() {
            self.after(HIDE_DELAY, hide);
        }
    }

    /// Pressing a button focuses it too, and that should not bring the text back.
    fn on_focus(&self, event: &web_sys::Event) {
        let keyboard = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::Element>().ok())
            .is_some_and(|target| target.matches(":focus-visible").unwrap_or(false));
        if keyboard {
            self.focused.set(true);
            self.cancel();
            show(&self.id);
        }
    }

    fn on_blur(&self) {
        self.focused.set(false);
        if !self.hovered.get() {
            self.hide();
        }
    }

    fn hide(&self) {
        self.cancel();
        hide(&self.id);
    }

    fn cancel(&self) -> u32 {
        let token = self.generation.get().wrapping_add(1);
        self.generation.set(token);
        token
    }

    fn after(&self, delay: i32, action: fn(&str)) {
        let token = self.cancel();
        let generation = Rc::clone(&self.generation);
        let id = self.id.clone();
        timeout(delay, move || {
            if generation.get() == token {
                action(&id);
            }
        });
    }
}

/// The window, or `None` when the page renders on a server.
fn browser_window() -> Option<web_sys::Window> {
    #[cfg(target_arch = "wasm32")]
    {
        web_sys::window()
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        None
    }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    browser_window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

fn show(id: &str) {
    describe(id);
    if let Some(text) = find(id) {
        // It throws when the text is already showing.
        let _ = text.show_popover();
    }
}

fn hide(id: &str) {
    if let Some(text) = find(id) {
        let _ = text.hide_popover();
    }
}

/// Adds the text to the control's `aria-describedby`, beside what is there.
fn describe(id: &str) {
    let controls = "a[href], button, input, select, textarea, [role=\"button\"], [tabindex]";
    let Some(control) = find(id)
        .and_then(|text| text.parent_element())
        .and_then(|wrap| wrap.query_selector(controls).ok().flatten())
    else {
        return;
    };
    let current = control.get_attribute("aria-describedby").unwrap_or_default();
    if !current.split_whitespace().any(|other| other == id) {
        let _ = control.set_attribute("aria-describedby", format!("{current} {id}").trim());
    }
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
    if id == 1 {
        install_escape();
    }
    let id = format!("tesso-tooltip-{id}");
    // The control is on the page by the next turn.
    let described = id.clone();
    timeout(0, move || describe(&described));
    id
}

/// Escape hides the text wherever focus is. It stops there, so a dialog around it stays open.
fn install_escape() {
    let Some(document) = browser_window().and_then(|window| window.document()) else {
        return;
    };
    let page = document.clone();
    let closure = Closure::<dyn Fn(web_sys::Event)>::new(move |event: web_sys::Event| {
        let escape = event
            .dyn_ref::<web_sys::KeyboardEvent>()
            .is_some_and(|event| event.key() == "Escape");
        if !escape {
            return;
        }
        while let Ok(Some(text)) = page.query_selector(".tesso-tooltip-text:popover-open") {
            let Ok(text) = text.dyn_into::<web_sys::HtmlElement>() else {
                return;
            };
            event.prevent_default();
            event.stop_propagation();
            if text.hide_popover().is_err() {
                return;
            }
        }
    });
    let _ = document.add_event_listener_with_callback_and_bool("keydown", closure.as_ref().unchecked_ref(), true);
    closure.forget();
}

fusor::template!("web/components/tooltip.html");
