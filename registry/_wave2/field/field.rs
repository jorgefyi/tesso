//! Field copied by `tesso add field`.
//!
//! A label, help text, and an error message for one form control, the child.
//! Field gives the control its `id`, so they all stay linked to it even when the
//! same form is on the page twice. Checkbox, Switch, and RadioGroup have a label
//! of their own, so leave `label` off for those. The control looks invalid while
//! `error` has text. `required` shows a marker and sets `aria-required`;
//! checking the value is still up to the form.

use std::cell::Cell;

use fusor::prelude::*;

use crate::control::FieldInfo;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct FieldInputs {
    #[input(default = "")]
    pub label: &'static str,
    #[input(default = "")]
    pub help: &'static str,
    #[input(default = String::new().into())]
    pub error: Live<String>,
    #[input(default = false)]
    pub required: bool,
    #[input(default = "")]
    pub id: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Field {
    label: &'static str,
    help: &'static str,
    help_id: String,
    error_id: String,
    info: FieldInfo,
    class: &'static str,
}

thread_local! {
    static NEXT_ID: Cell<u32> = const { Cell::new(1) };
}

impl fusor::FromInputs for Field {
    type Inputs = FieldInputs;
    type Error = String;

    fn from_inputs(inputs: FieldInputs, owner: OwnerHandle) -> Result<Self, String> {
        let id = if inputs.id.is_empty() {
            format!("tesso-field-{}", NEXT_ID.replace(NEXT_ID.get() + 1))
        } else {
            inputs.id.to_owned()
        };
        let help_id = format!("{id}-help");
        let error_id = format!("{id}-error");
        let info = FieldInfo {
            error_id: if inputs.help.is_empty() {
                error_id.clone()
            } else {
                format!("{help_id} {error_id}")
            },
            id,
            error: inputs.error,
            required: inputs.required,
        };
        owner
            .provide::<FieldInfo>(info.clone())
            .map_err(|error| error.to_string())?;
        Ok(Self {
            class: inputs.class,
            label: inputs.label,
            help: inputs.help,
            help_id,
            error_id,
            info,
        })
    }
}

impl Field {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-field");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    /// Left off without a label, because the control has its own.
    fn label_for(&self) -> Option<&str> {
        (!self.label.is_empty()).then_some(self.info.id.as_str())
    }
}

fusor::template!("web/components/field.html");
