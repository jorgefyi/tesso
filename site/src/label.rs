//! Label copied by `tesso add label`.
//!
//! Associates visible text with a control via `for_id` (native `for`). Set
//! `required` to show a required marker; the control still owns the native
//! `required` / `aria-required` attributes.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Label {
    #[input]
    for_id: &'static str,
    #[input(default = false)]
    required: bool,
}

impl Label {
    fn hide_required(&self) -> bool {
        !self.required
    }
}

fusor::template!("web/components/label.html");
