//! Input copied by `tesso add input`.
//!
//! Controlled single-line field. The page owns a `Signal<String>` and passes it
//! as `value`; typing writes back into that signal. `type_name` maps to the
//! native `type` attribute (`type` is a Rust keyword). `disabled` and `invalid`
//! are `Live<bool>`, so they can follow a signal. Pair with Label via
//! matching `id` / `for_id`.

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Input {
    #[input(default = "")]
    id: &'static str,
    #[input(default = "")]
    name: &'static str,
    #[input(default = "text")]
    type_name: &'static str,
    #[input(default = "")]
    placeholder: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input]
    value: Signal<String>,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[input(default = false.into())]
    invalid: Live<bool>,
}

impl Input {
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

    fn placeholder_attr(&self) -> Option<&str> {
        if self.placeholder.is_empty() {
            None
        } else {
            Some(self.placeholder)
        }
    }

    fn aria_invalid(&self) -> Option<&'static str> {
        if self.invalid.get() {
            Some("true")
        } else {
            None
        }
    }

    fn on_input(&self, event: &web_sys::Event) {
        let Some(target) = event.target() else {
            return;
        };
        let Ok(input) = target.dyn_into::<web_sys::HtmlInputElement>() else {
            return;
        };
        self.value.set(input.value());
    }
}

fusor::template!("web/components/input.html");
