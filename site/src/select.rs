//! Select copied by `tesso add select`.
//!
//! Native single-choice select. The page owns a `Signal<String>` and passes it
//! as `value`, with `<option>` elements as children. Fusor's `bind` keeps the
//! signal and the chosen option in sync; an option without a `value` attribute
//! stands for its text. Start the signal on one of the option values (or `""`
//! with a placeholder `<option value="">`). `size` is `sm`, `md` (default), or
//! `lg`. Pair with Label via matching `id` / `for_id`.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Select {
    #[input(default = "")]
    id: &'static str,
    #[input(default = "")]
    name: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input]
    value: Signal<String>,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[input(default = false.into())]
    invalid: Live<bool>,
}

impl Select {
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

    fn aria_invalid(&self) -> Option<&'static str> {
        if self.invalid.get() {
            Some("true")
        } else {
            None
        }
    }
}

fusor::template!("web/components/select.html");
