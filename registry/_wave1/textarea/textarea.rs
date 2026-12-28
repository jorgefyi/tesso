//! Textarea copied by `tesso add textarea`.
//!
//! Controlled multi-line field. The page owns a `Signal<String>` as `value`;
//! typing writes back into that signal. Pair with Label via matching `id` /
//! `for_id`. Auto-resize is out of scope.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Textarea {
    #[input(default = "")]
    id: &'static str,
    #[input(default = "")]
    name: &'static str,
    #[input(default = "")]
    placeholder: &'static str,
    #[input(default = "4")]
    rows: &'static str,
    #[input]
    value: Signal<String>,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[input(default = false.into())]
    invalid: Live<bool>,
}

impl Textarea {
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
}

fusor::template!("web/components/textarea.html");
