//! Switch copied by `tesso add switch`.
//!
//! On/off control with `role="switch"`. The page owns a `Signal<bool>` as
//! `checked`; pressing the control toggles that signal. Prefer Switch for
//! immediate settings; use Checkbox for values submitted with a form.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Switch {
    #[input(default = "")]
    id: &'static str,
    #[input]
    checked: Signal<bool>,
    #[input(default = false.into())]
    disabled: Live<bool>,
}

impl Switch {
    fn id_attr(&self) -> Option<&str> {
        if self.id.is_empty() {
            None
        } else {
            Some(self.id)
        }
    }

    fn toggle(&self) {
        if self.disabled.get() {
            return;
        }
        self.checked.set(!self.checked.get());
    }
}

fusor::template!("web/components/switch.html");
