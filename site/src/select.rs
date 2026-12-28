//! Select copied by `tesso add select`.
//!
//! Native single-choice select, with `<option>` elements as children. `value`
//! is what it edits: a `Signal<String>`, a signal of any type that parses from
//! an option's value, or a `TextField<T>` from `fusor_std::forms`, followed by
//! `.into()`. Fusor's `bind` keeps the value and the chosen option in sync; an
//! option without a `value` attribute stands for its text. Start the value on
//! one of the option values (or `""` with a placeholder `<option value="">`).
//! `size` is `sm`, `md` (default), or `lg`. Put it in a Field for a label and
//! an error message, or pair it with Label via matching `id` / `for_id`.

use fusor::prelude::*;

use crate::control::{ControlAttrs, Text};
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct SelectInputs {
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    #[input(default = "md")]
    pub size: &'static str,
    pub value: Text,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
}

pub struct Select {
    attrs: ControlAttrs,
    size: &'static str,
    value: Text,
    disabled: Live<bool>,
}

impl fusor::FromInputs for Select {
    type Inputs = SelectInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: SelectInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            size: inputs.size,
            value: inputs.value,
            disabled: inputs.disabled,
        })
    }
}

fusor::template!("web/components/select.html");
