//! Switch copied by `tesso add switch`.
//!
//! On/off control with `role="switch"`. The page owns a `Signal<bool>` as
//! `checked`; pressing the control toggles that signal. Prefer Switch for
//! immediate settings; use Checkbox for values submitted with a form. Put it in a
//! Field for help text and an error message.

use fusor::prelude::*;

use crate::control::ControlAttrs;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct SwitchInputs {
    #[input(default = "")]
    pub id: &'static str,
    pub checked: Signal<bool>,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Switch {
    attrs: ControlAttrs,
    checked: Signal<bool>,
    disabled: Live<bool>,
    class: &'static str,
}

impl fusor::FromInputs for Switch {
    type Inputs = SwitchInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: SwitchInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            class: inputs.class,
            attrs: ControlAttrs::new(&owner, inputs.id, "", inputs.invalid),
            checked: inputs.checked,
            disabled: inputs.disabled,
        })
    }
}

impl Switch {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-switch");
        if self.attrs.invalid() {
            out.push_str(" tesso-switch-invalid");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn toggle(&self) {
        if self.disabled.get() {
            return;
        }
        self.checked.set(!self.checked.get());
    }
}

fusor::template!("web/components/switch.html");
