//! Checkbox copied by `tesso add checkbox`.
//!
//! Native checkbox with a label slot. The page owns a `Signal<bool>` as
//! `checked`; change events write back into that signal. Indeterminate state
//! is out of scope (needs an element ref). Put it in a Field for help text and an
//! error message.

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::control::ControlAttrs;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct CheckboxInputs {
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    pub checked: Signal<bool>,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
}

pub struct Checkbox {
    attrs: ControlAttrs,
    checked: Signal<bool>,
    disabled: Live<bool>,
}

impl fusor::FromInputs for Checkbox {
    type Inputs = CheckboxInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: CheckboxInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            checked: inputs.checked,
            disabled: inputs.disabled,
        })
    }
}

impl Checkbox {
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
