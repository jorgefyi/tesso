//! Radio copied by `tesso add radio-group`.
//!
//! One native radio with a label slot. Every Radio in a group shares the same
//! `name` and the same `Signal<String>` as `selected`; the radio whose `value`
//! equals the signal is checked, and choosing one writes its `value` back.
//! Arrow keys move between radios with the same `name`, natively.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Radio {
    #[input]
    name: &'static str,
    #[input]
    value: &'static str,
    #[input]
    selected: Signal<String>,
    #[input(default = "")]
    id: &'static str,
    #[input(default = false.into())]
    disabled: Live<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Radio {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-radio");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn id_attr(&self) -> Option<&str> {
        if self.id.is_empty() {
            None
        } else {
            Some(self.id)
        }
    }

    fn is_checked(&self) -> bool {
        self.selected.get() == self.value
    }

    fn choose(&self) {
        if self.disabled.get() {
            return;
        }
        self.selected.set(self.value.to_owned());
    }
}

fusor::template!("web/components/radio.html");
