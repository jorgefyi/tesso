//! Input copied by `tesso add input`.
//!
//! Single-line text field. `value` is what it edits: a `Signal<String>`, a
//! number signal, or a `TextField<T>` from `fusor_std::forms`, followed by
//! `.into()`. `type_name` maps to the native `type` attribute (`type` is a Rust
//! keyword). `disabled` and `invalid` are `Live<bool>`, so they can follow a
//! signal. Put it in a Field for a label and an error message, or pair it with
//! Label via matching `id` / `for_id`.

use std::cell::{Cell, RefCell};

use fusor::bind::TextValue;
use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::control::{ControlAttrs, Text, filled};
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct InputInputs {
    #[input(default = "")]
    pub id: &'static str,
    #[input(default = "")]
    pub name: &'static str,
    #[input(default = "text")]
    pub type_name: &'static str,
    #[input(default = "")]
    pub input_mode: &'static str,
    #[input(default = "")]
    pub autocomplete: &'static str,
    #[input(default = "")]
    pub placeholder: &'static str,
    #[input(default = "md")]
    pub size: &'static str,
    pub value: Text,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = false.into())]
    pub invalid: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Input {
    attrs: ControlAttrs,
    type_name: &'static str,
    input_mode: &'static str,
    autocomplete: &'static str,
    placeholder: &'static str,
    size: &'static str,
    value: Text,
    disabled: Live<bool>,
    /// What the user last typed. It can differ from the value's own text, such
    /// as "1." in a number field.
    typed: RefCell<String>,
    composing: Cell<bool>,
    class: &'static str,
}

impl fusor::FromInputs for Input {
    type Inputs = InputInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: InputInputs, owner: OwnerHandle) -> Result<Self, Self::Error> {
        Ok(Self {
            class: inputs.class,
            attrs: ControlAttrs::new(&owner, inputs.id, inputs.name, inputs.invalid),
            type_name: inputs.type_name,
            input_mode: inputs.input_mode,
            autocomplete: inputs.autocomplete,
            placeholder: inputs.placeholder,
            size: inputs.size,
            typed: RefCell::new(untrack(|| inputs.value.0.text())),
            value: inputs.value,
            disabled: inputs.disabled,
            composing: Cell::new(false),
        })
    }
}

// Fusor's `bind` needs a type written in the template, and `type_name` is an
// input. These handlers follow the same rules as `bind`.
impl Input {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-input");
        match self.size {
            "sm" => out.push_str(" tesso-input-sm"),
            "md" => out.push_str(" tesso-input-md"),
            "lg" => out.push_str(" tesso-input-lg"),
            _ => {}
        }
        if self.attrs.invalid() {
            out.push_str(" tesso-input-invalid");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    /// The value's text, or what the user typed while that stands for the same
    /// value or an input method is still composing it.
    fn text(&self) -> String {
        let typed = self.typed.borrow().clone();
        if self.value.0.shows(&typed) || self.composing.get() {
            typed
        } else {
            self.value.0.text()
        }
    }

    fn edit(&self, event: &web_sys::Event) {
        let Some(input) = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::HtmlInputElement>().ok())
        else {
            return;
        };
        self.typed.replace(input.value());
        self.value.0.edit(input.value());
    }

    fn compose(&self, composing: bool, event: &web_sys::Event) {
        self.composing.set(composing);
        self.edit(event);
    }
}

fusor::template!("web/components/input.html");
