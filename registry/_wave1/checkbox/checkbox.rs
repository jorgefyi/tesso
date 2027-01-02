//! Checkbox copied by `tesso add checkbox`.
//!
//! Native checkbox with a label slot. The page owns a `Signal<bool>` as
//! `checked`; change events write back into that signal. While `indeterminate`
//! is true it shows a dash, for a box that stands for several others. Put it in a
//! Field for help text and an error message.
//!
//! HTML has no attribute for the dash, and Fusor has no element ref, so the box is
//! found by `data-tesso-checkbox`.

use std::cell::Cell;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::control::ControlAttrs;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct CheckboxInputs {
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    pub checked: Signal<bool>,
    /// Some of the boxes this one stands for are checked, but not all.
    #[input(default = false.into())]
    pub indeterminate: Live<bool>,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Checkbox {
    attrs: ControlAttrs,
    checked: Signal<bool>,
    disabled: Live<bool>,
    class: &'static str,
    mark: String,
    _dash: Effect,
}

impl fusor::FromInputs for Checkbox {
    type Inputs = CheckboxInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: CheckboxInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        let mark = next_mark();
        let dash = effect({
            let mark = mark.clone();
            let checked = inputs.checked.clone();
            move || {
                let indeterminate = inputs.indeterminate.get();
                // A press takes the dash away, so put it back when that changes `checked`.
                checked.get();
                let mark = mark.clone();
                // The box is on the page by the next turn.
                next_turn(move || {
                    if let Some(input) = find(&mark) {
                        input.set_indeterminate(indeterminate);
                    }
                });
            }
        });
        Ok(Self {
            class: inputs.class,
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            checked: inputs.checked,
            disabled: inputs.disabled,
            mark,
            _dash: dash,
        })
    }
}

impl Checkbox {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-checkbox");
        if self.attrs.invalid() {
            out.push_str(" tesso-checkbox-invalid");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn on_change(&self, event: &web_sys::Event) {
        let Some(target) = event.target() else {
            return;
        };
        let Ok(input) = target.dyn_into::<web_sys::HtmlInputElement>() else {
            return;
        };
        self.checked.set(input.checked());
    }
}

/// `None` outside a browser, where `web_sys::window` panics.
fn browser_window() -> Option<web_sys::Window> {
    if cfg!(target_arch = "wasm32") { web_sys::window() } else { None }
}

fn find(mark: &str) -> Option<web_sys::HtmlInputElement> {
    let selector = format!("[data-tesso-checkbox=\"{mark}\"]");
    browser_window()?.document()?.query_selector(&selector).ok()??.dyn_into().ok()
}

fn next_turn(action: impl FnOnce() + 'static) {
    if let Some(window) = browser_window() {
        let callback = Closure::once_into_js(action);
        let _ = window.set_timeout_with_callback(callback.unchecked_ref());
    }
}

fn next_mark() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    NEXT.with(|next| next.replace(next.get() + 1)).to_string()
}

fusor::template!("web/components/checkbox.html");
