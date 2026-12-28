//! Checkbox copied by `tesso add checkbox`.
//!
//! Native checkbox with a label slot. The page owns a `Signal<bool>` as
//! `checked`; change events write back into that signal. Indeterminate state
//! is out of scope (needs an element ref).

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Checkbox {
    #[input(default = "")]
    id: &'static str,
    #[input(default = "")]
    name: &'static str,
    #[input]
    checked: Signal<bool>,
    #[input(default = false.into())]
    disabled: Live<bool>,
}

impl Checkbox {
    fn id_attr(&self) -> Option<&str> {
        if self.id.is_empty() {
            None
        } else {
            Some(self.id)
        }
    }

    fn name_attr(&self) -> Option<&str> {
        if self.name.is_empty() {
            None
        } else {
            Some(self.name)
        }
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

fusor::template!("web/components/checkbox.html");
