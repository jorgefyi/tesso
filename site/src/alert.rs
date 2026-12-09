//! Alert copied by `tesso add alert`.
//!
//! Inline status banner. Variants: `info`, `success`, `warning`, `danger`.
//! `danger` uses `role="alert"`; the others use `role="status"`. An empty
//! `title` hides the title line. Not dismissible and not a toast.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Alert {
    #[input(default = "info")]
    variant: &'static str,
    #[input(default = "")]
    title: &'static str,
}

impl Alert {
    fn role(&self) -> &'static str {
        if self.variant == "danger" {
            "alert"
        } else {
            "status"
        }
    }
}

fusor::template!("web/components/alert.html");
