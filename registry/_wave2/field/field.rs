//! Field copied by `tesso add field`.
//!
//! A label, one Input, Textarea, or Select as the child, and an error message.
//! Field gives the control its `id`, so the label and error stay linked to it
//! even when the same form is on the page twice. The control looks invalid
//! while `error` has text. `required` shows a marker and sets `aria-required`;
//! checking the value is still up to the form.

use std::cell::Cell;

use fusor::prelude::*;

use crate::control::FieldInfo;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct FieldInputs {
    pub label: &'static str,
    #[input(default = String::new().into())]
    pub error: Live<String>,
    #[input(default = false)]
    pub required: bool,
    #[input(default = "")]
    pub id: &'static str,
}

pub struct Field {
    label: &'static str,
    info: FieldInfo,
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
        let info = FieldInfo {
            error_id: format!("{id}-error"),
            id,
            error: inputs.error,
            required: inputs.required,
        };
        owner
            .provide::<FieldInfo>(info.clone())
            .map_err(|error| error.to_string())?;
        Ok(Self {
            label: inputs.label,
            info,
        })
    }
}

fusor::template!("web/components/field.html");
