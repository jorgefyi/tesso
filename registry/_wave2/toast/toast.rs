//! Toast copied by `tesso add toast`.
//!
//! Transient message in a fixed live region. `open` is a `Signal<bool>` the
//! page owns: set it to true to show the toast; the Dismiss button, Escape, and
//! the timer set it back to false. The region stays mounted so assistive tech
//! is listening before the message appears. `variant` is `info` (default),
//! `success`, `warning`, or `danger`; `danger` uses `role="alert"`, the others
//! `role="status"`. `duration_ms` is how long it stays open (default 5000); 0
//! keeps it until dismissed. The timer pauses while the pointer or focus is on
//! the toast. `title` is fixed; pass `live_title` for one that changes, which
//! replaces `title` unless it is empty. For several toasts at once, use Toaster.
//! Alert is the inline, persistent banner; Toast is the transient one.

use std::cell::Cell;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct ToastInputs {
    pub open: Signal<bool>,
    #[input(default = "")]
    pub title: &'static str,
    /// Used instead of `title` while it is not empty.
    #[input(default = String::new().into())]
    pub live_title: Live<String>,
    #[input(default = "info")]
    pub variant: &'static str,
    #[input(default = 5000)]
    pub duration_ms: i32,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Toast {
    open: Signal<bool>,
    title: &'static str,
    live_title: Live<String>,
    variant: &'static str,
    class: &'static str,
    timer: Timer,
    _effect: fusor::CleanupEffect,
}

impl fusor::FromInputs for Toast {
    type Inputs = ToastInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: Self::Inputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let timer = Timer {
            open: inputs.open.clone(),
            delay: inputs.duration_ms,
            generation: Rc::new(Cell::new(0)),
            hovered: Rc::new(Cell::new(false)),
            focused: Rc::new(Cell::new(false)),
        };
        let effect = fusor::effect_with_cleanup({
            let open = inputs.open.clone();
            let timer = timer.clone();
            move || {
                if open.get() {
                    timer.hovered.set(false);
                    timer.focused.set(false);
                    timer.start();
                }
                Cancel(timer.clone())
            }
        });
        Ok(Self {
            open: inputs.open,
            title: inputs.title,
            live_title: inputs.live_title,
            variant: inputs.variant,
            class: inputs.class,
            timer,
            _effect: effect,
        })
    }
}

impl Toast {
    fn region_classes(&self) -> String {
        let mut out = String::from("tesso-toast-region");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn toast_classes(&self) -> String {
        let mut out = String::from("tesso-toast");
        match self.variant {
            "info" => out.push_str(" tesso-toast-info"),
            "success" => out.push_str(" tesso-toast-success"),
            "warning" => out.push_str(" tesso-toast-warning"),
            "danger" => out.push_str(" tesso-toast-danger"),
            _ => {}
        }
        out
    }

    fn hidden(&self) -> bool {
        !self.open.get()
    }

    fn role(&self) -> &'static str {
        if self.variant == "danger" {
            "alert"
        } else {
            "status"
        }
    }

    fn effective_title(&self) -> String {
        let live = self.live_title.get();
        if live.is_empty() { self.title.to_owned() } else { live }
    }

    fn title_hidden(&self) -> bool {
        self.effective_title().is_empty()
    }

    /// Empty while closed, so opening changes the region's text and is announced.
    fn shown_title(&self) -> String {
        if self.open.get() { self.effective_title() } else { String::new() }
    }

    fn dismiss(&self) {
        self.open.set(false);
    }

    fn on_hover(&self, hovered: bool) {
        self.timer.hovered.set(hovered);
        self.hold_or_start();
    }

    fn on_focus(&self, focused: bool) {
        self.timer.focused.set(focused);
        self.hold_or_start();
    }

    /// The timer runs again only when neither the pointer nor focus is on the toast.
    fn hold_or_start(&self) {
        if self.timer.hovered.get() || self.timer.focused.get() {
            self.timer.cancel();
        } else if self.open.get() {
            self.timer.start();
        }
    }

    fn on_keydown(&self, event: &web_sys::Event) {
        let escape = event
            .dyn_ref::<web_sys::KeyboardEvent>()
            .is_some_and(|event| event.key() == "Escape");
        if escape {
            self.dismiss();
        }
    }
}

fusor::template!("web/components/toast.html");

#[derive(Clone)]
struct Timer {
    open: Signal<bool>,
    delay: i32,
    generation: Rc<Cell<u32>>,
    hovered: Rc<Cell<bool>>,
    focused: Rc<Cell<bool>>,
}

impl Timer {
    fn start(&self) {
        let token = self.cancel();
        if self.delay <= 0 {
            return;
        }
        let Some(window) = browser_window() else {
            return;
        };
        let open = self.open.clone();
        let generation = Rc::clone(&self.generation);
        let callback = Closure::once_into_js(move || {
            if generation.get() == token {
                open.set(false);
            }
        });
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
            callback.unchecked_ref(),
            self.delay,
        );
    }

    /// Invalidates any pending timeout and returns the new generation.
    fn cancel(&self) -> u32 {
        let token = self.generation.get().wrapping_add(1);
        self.generation.set(token);
        token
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

struct Cancel(Timer);

impl Drop for Cancel {
    fn drop(&mut self) {
        self.0.cancel();
    }
}
