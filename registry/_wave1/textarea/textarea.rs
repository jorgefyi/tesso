//! Textarea copied by `tesso add textarea`.
//!
//! Multi-line text field. `value` is what it edits: a `Signal<String>` or a
//! `TextField<T>` from `fusor_std::forms`, followed by `.into()`. Put it in a
//! Field for a label and an error message, or pair it with Label via matching
//! `id` / `for_id`. Auto-resize is out of scope.

use fusor::prelude::*;

use crate::control::{ControlAttrs, Text, filled};
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct TextareaInputs {
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    #[input(default = "")]
    pub placeholder: &'static str,
    #[input(default = "4")]
    pub rows: &'static str,
    pub value: Text,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Textarea {
    attrs: ControlAttrs,
    placeholder: &'static str,
    rows: &'static str,
    value: Text,
    disabled: Live<bool>,
    class: &'static str,
}

impl fusor::FromInputs for Textarea {
    type Inputs = TextareaInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: TextareaInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            class: inputs.class,
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            placeholder: inputs.placeholder,
            rows: inputs.rows,
            value: inputs.value,
            disabled: inputs.disabled,
        })
    }
}

impl Textarea {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-textarea");
        if self.attrs.invalid() {
            out.push_str(" tesso-textarea-invalid");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/textarea.html");
