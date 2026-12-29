//! Toaster copied by `tesso add toast`.
//!
//! Shows any number of toasts at once, stacked in one corner. Make one
//! `ToastQueue`, keep it in your page, and clone it wherever a message can
//! start: `queue.success("Saved", "Your changes are live.")`. Put one
//! `<Toaster queue="{{ state.toasts.clone() }}">` on the page to show them.
//!
//! `position` is `bottom-end` (default), `top-end`, `bottom-start`, or
//! `top-start`. `duration_ms` is how long a toast stays (default 5000), unless
//! it was pushed with its own; 0 keeps it until dismissed. A toast's timer
//! pauses while the pointer or focus is on it, and Escape dismisses it.
//! Dismissing with the keyboard moves focus to the next toast. After the last
//! one, or after a click, focus goes back to where it was before the toasts.
//!
//! The root is the live region, on the page before any toast, so screen readers
//! announce each one. Only `danger` has a role of its own, to interrupt.
//!
//! For a single message tied to a `Signal<bool>`, use Toast.

// A page that only uses Toast leaves this file unused.
#![allow(dead_code)]

use std::cell::{Cell, RefCell};
use std::collections::HashMap;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

#[derive(Clone, PartialEq)]
pub struct ToastItem {
    pub id: u32,
    pub title: String,
    pub body: String,
    pub variant: &'static str,
    /// `None` uses the Toaster's `duration_ms`.
    pub duration_ms: Option<i32>,
}

/// The toasts on show, oldest first. Clones share the same toasts.
#[derive(Clone)]
pub struct ToastQueue {
    items: Signal<Vec<ToastItem>>,
    next_id: Rc<Cell<u32>>,
}

impl Default for ToastQueue {
    fn default() -> Self {
        Self::new()
    }
}

impl ToastQueue {
    pub fn new() -> Self {
        Self {
            items: signal(Vec::new()),
            next_id: Rc::new(Cell::new(1)),
        }
    }

    /// Adds a toast and returns its id, which `dismiss` takes.
    pub fn push(
        &self,
        title: impl Into<String>,
        body: impl Into<String>,
        variant: &'static str,
        duration_ms: Option<i32>,
    ) -> u32 {
        let id = self.next_id.get();
        self.next_id.set(id.wrapping_add(1));
        let item = ToastItem {
            id,
            title: title.into(),
            body: body.into(),
            variant,
            duration_ms,
        };
        self.items.update(|items| items.push(item));
        id
    }

    pub fn info(&self, title: impl Into<String>, body: impl Into<String>) -> u32 {
        self.push(title, body, "info", None)
    }

    pub fn success(&self, title: impl Into<String>, body: impl Into<String>) -> u32 {
        self.push(title, body, "success", None)
    }

    pub fn warning(&self, title: impl Into<String>, body: impl Into<String>) -> u32 {
        self.push(title, body, "warning", None)
    }

    pub fn danger(&self, title: impl Into<String>, body: impl Into<String>) -> u32 {
        self.push(title, body, "danger", None)
    }

    pub fn dismiss(&self, id: u32) {
        self.items.update(|items| items.retain(|item| item.id != id));
    }

    pub fn clear(&self) {
        self.items.set(Vec::new());
    }

    pub fn items(&self) -> Vec<ToastItem> {
        self.items.get()
    }
}

#[derive(fusor::Inputs)]
pub struct ToasterInputs {
    pub queue: ToastQueue,
    #[input(default = "bottom-end")]
    pub position: &'static str,
    #[input(default = 5000)]
    pub duration_ms: i32,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Toaster {
    queue: ToastQueue,
    position: &'static str,
    class: &'static str,
    timers: Timers,
    /// What had focus before the toasts did.
    came_from: RefCell<Option<web_sys::HtmlElement>>,
    _sync: Effect,
    _cancel: CleanupEffect,
}

impl fusor::FromInputs for Toaster {
    type Inputs = ToasterInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: Self::Inputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let timers = Timers {
            queue: inputs.queue.clone(),
            by_id: Rc::default(),
        };
        let sync = effect({
            let timers = timers.clone();
            let default_delay = inputs.duration_ms;
            move || timers.sync(&timers.queue.items(), default_delay)
        });
        // Reads no signal, so its guard drops only on unmount. A guard on the
        // effect above would restart every timer whenever a toast came or went.
        let cancel = effect_with_cleanup({
            let timers = timers.clone();
            move || CancelAll(timers.clone())
        });
        Ok(Self {
            queue: inputs.queue,
            position: inputs.position,
            class: inputs.class,
            timers,
            came_from: RefCell::new(None),
            _sync: sync,
            _cancel: cancel,
        })
    }
}

impl Toaster {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-toaster");
        match self.position {
            "top-end" => out.push_str(" tesso-toaster-top-end"),
            "bottom-start" => out.push_str(" tesso-toaster-bottom-start"),
            "top-start" => out.push_str(" tesso-toaster-top-start"),
            _ => out.push_str(" tesso-toaster-bottom-end"),
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn item_classes(&self, variant: &str) -> String {
        let mut out = String::from("tesso-toast");
        match variant {
            "info" => out.push_str(" tesso-toast-info"),
            "success" => out.push_str(" tesso-toast-success"),
            "warning" => out.push_str(" tesso-toast-warning"),
            "danger" => out.push_str(" tesso-toast-danger"),
            _ => {}
        }
        out
    }

    fn item_role(&self, variant: &str) -> Option<&'static str> {
        (variant == "danger").then_some("alert")
    }

    fn items(&self) -> Vec<ToastItem> {
        self.queue.items()
    }

    fn on_hover(&self, id: u32, hovered: bool) {
        self.timers.hold_or_start(id, |timer| timer.hovered = hovered);
    }

    fn on_focusin(&self, id: u32, event: &web_sys::Event) {
        self.timers.hold_or_start(id, |timer| timer.focused = true);
        let from = event
            .dyn_ref::<web_sys::FocusEvent>()
            .and_then(|event| event.related_target())
            .and_then(|target| target.dyn_into::<web_sys::HtmlElement>().ok())
            .filter(|from| matches!(from.closest(".tesso-toaster"), Ok(None)));
        if from.is_some() {
            *self.came_from.borrow_mut() = from;
        }
    }

    fn on_focusout(&self, id: u32) {
        self.timers.hold_or_start(id, |timer| timer.focused = false);
    }

    /// Enter and Space click too, with a `detail` of 0.
    fn on_dismiss(&self, id: u32, event: &web_sys::Event) {
        let keyboard = event.dyn_ref::<web_sys::UiEvent>().is_some_and(|event| event.detail() == 0);
        self.dismiss(id, event, keyboard);
    }

    fn on_keydown(&self, id: u32, event: &web_sys::Event) {
        let escape = event
            .dyn_ref::<web_sys::KeyboardEvent>()
            .is_some_and(|event| event.key() == "Escape");
        if escape {
            self.dismiss(id, event, true);
        }
    }

    fn dismiss(&self, id: u32, event: &web_sys::Event, keyboard: bool) {
        self.move_focus(event, keyboard);
        self.queue.dismiss(id);
    }

    /// Takes focus out of the toast the event is in, before the toast goes.
    fn move_focus(&self, event: &web_sys::Event, keyboard: bool) {
        let toast = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::Element>().ok())
            .and_then(|target| target.closest(".tesso-toast").ok().flatten());
        let Some(toast) = toast.filter(|toast| matches!(toast.query_selector(":focus"), Ok(Some(_)))) else {
            return;
        };
        // A click leaves the other toasts alone, since focus would hold their timers.
        let other = keyboard
            .then(|| toast.next_element_sibling().or_else(|| toast.previous_element_sibling()))
            .flatten()
            .and_then(|other| other.query_selector(".tesso-toast-close").ok().flatten())
            .and_then(|button| button.dyn_into::<web_sys::HtmlElement>().ok());
        if let Some(button) = other {
            let _ = button.focus();
        } else if let Some(from) = self.came_from.take() {
            // The page may have scrolled since.
            let options = web_sys::FocusOptions::new();
            options.set_prevent_scroll(true);
            let _ = from.focus_with_options(&options);
        }
    }
}

fusor::template!("web/components/toaster.html");

struct ItemTimer {
    /// Raising it cancels any pending timeout.
    generation: u32,
    hovered: bool,
    focused: bool,
    delay: i32,
}

/// One timer for each toast on show. A toast that left has no entry, which
/// cancels its pending timeout too, since ids are not used twice.
#[derive(Clone)]
struct Timers {
    queue: ToastQueue,
    by_id: Rc<RefCell<HashMap<u32, ItemTimer>>>,
}

impl Timers {
    /// Starts a timer for each new toast and drops those of toasts that left.
    fn sync(&self, items: &[ToastItem], default_delay: i32) {
        let mut added = Vec::new();
        {
            let mut by_id = self.by_id.borrow_mut();
            by_id.retain(|id, _| items.iter().any(|item| item.id == *id));
            for item in items {
                by_id.entry(item.id).or_insert_with(|| {
                    added.push(item.id);
                    ItemTimer {
                        generation: 0,
                        hovered: false,
                        focused: false,
                        delay: item.duration_ms.unwrap_or(default_delay),
                    }
                });
            }
        }
        for id in added {
            self.start(id);
        }
    }

    /// The timer runs again only when neither the pointer nor focus is on the toast.
    fn hold_or_start(&self, id: u32, change: impl FnOnce(&mut ItemTimer)) {
        let held = {
            let mut by_id = self.by_id.borrow_mut();
            let Some(timer) = by_id.get_mut(&id) else {
                return;
            };
            change(timer);
            timer.generation = timer.generation.wrapping_add(1);
            timer.hovered || timer.focused
        };
        if !held {
            self.start(id);
        }
    }

    fn start(&self, id: u32) {
        let (token, delay) = {
            let mut by_id = self.by_id.borrow_mut();
            let Some(timer) = by_id.get_mut(&id) else {
                return;
            };
            timer.generation = timer.generation.wrapping_add(1);
            (timer.generation, timer.delay)
        };
        if delay <= 0 {
            return;
        }
        let Some(window) = browser_window() else {
            return;
        };
        let timers = self.clone();
        let callback = Closure::once_into_js(move || {
            let current = timers.by_id.borrow().get(&id).is_some_and(|timer| timer.generation == token);
            if current {
                timers.queue.dismiss(id);
            }
        });
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(callback.unchecked_ref(), delay);
    }
}

struct CancelAll(Timers);

impl Drop for CancelAll {
    fn drop(&mut self) {
        self.0.by_id.borrow_mut().clear();
    }
}

/// `None` when the page is rendered outside a browser.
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

#[cfg(test)]
mod tests {
    use super::*;

    fn ids(queue: &ToastQueue) -> Vec<u32> {
        queue.items().iter().map(|item| item.id).collect()
    }

    #[test]
    fn clones_share_one_queue() {
        let queue = ToastQueue::new();
        let first = queue.info("One", "");
        let second = queue.clone().danger("Two", "Body");
        assert_eq!(ids(&queue), [first, second]);
        queue.dismiss(first);
        assert_eq!(ids(&queue), [second]);
        queue.clear();
        assert!(ids(&queue).is_empty());
        assert_ne!(queue.info("Three", ""), first);
    }

    #[test]
    fn timers_follow_the_toasts_on_show() {
        let queue = ToastQueue::new();
        let timers = Timers { queue: queue.clone(), by_id: Rc::default() };
        let first = queue.info("One", "");
        timers.sync(&queue.items(), 5000);
        let second = queue.push("Two", "", "info", Some(0));
        timers.sync(&queue.items(), 5000);
        // The second toast did not restart the first one's timer.
        assert_eq!(timers.by_id.borrow()[&first].generation, 1);
        assert_eq!(timers.by_id.borrow()[&first].delay, 5000);
        assert_eq!(timers.by_id.borrow()[&second].delay, 0);
        queue.dismiss(first);
        timers.sync(&queue.items(), 5000);
        assert!(!timers.by_id.borrow().contains_key(&first));
        drop(CancelAll(timers.clone()));
        assert!(timers.by_id.borrow().is_empty());
    }
}
