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
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Alert {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-alert");
        match self.variant {
            "info" => out.push_str(" tesso-alert-info"),
            "success" => out.push_str(" tesso-alert-success"),
            "warning" => out.push_str(" tesso-alert-warning"),
            "danger" => out.push_str(" tesso-alert-danger"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn role(&self) -> &'static str {
        if self.variant == "danger" {
            "alert"
        } else {
            "status"
        }
    }
}

fusor::template!("web/components/alert.html");
