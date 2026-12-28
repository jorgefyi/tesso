//! RadioGroup copied by `tesso add radio-group`.
//!
//! Native `<fieldset>` whose `<legend>` names a set of Radio children.
//! `orientation` is `vertical` (default) or `horizontal`. `disabled` disables
//! every radio inside through the fieldset. Put the group in a Field for help text
//! and an error message. The role is `radiogroup` because a plain fieldset cannot
//! be marked invalid or required.

use fusor::prelude::*;

use crate::control::ControlAttrs;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct RadioGroupInputs {
    pub legend: &'static str,
    #[input(default = "vertical")]
    pub orientation: &'static str,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct RadioGroup {
    attrs: ControlAttrs,
    legend: &'static str,
    orientation: &'static str,
    disabled: Live<bool>,
    class: &'static str,
}

impl fusor::FromInputs for RadioGroup {
    type Inputs = RadioGroupInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: RadioGroupInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            class: inputs.class,
            attrs: ControlAttrs::new(&owner, "", "", inputs.invalid),
            legend: inputs.legend,
            orientation: inputs.orientation,
            disabled: inputs.disabled,
        })
    }
}

impl RadioGroup {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-radio-group");
        if self.attrs.invalid() {
            out.push_str(" tesso-radio-group-invalid");
        }
        if self.orientation == "horizontal" {
            out.push_str(" tesso-radio-group-horizontal");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/radio_group.html");
