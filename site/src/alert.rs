//! Alert copied by `tesso add alert`.
//!
//! Inline status banner. Variants: `info`, `success`, `warning`, `danger`.
//! `danger` uses `role="alert"`; the others use `role="status"`. An empty
//! `title` hides the title line. Not dismissible and not a toast.
//!
//! `variant` and `title` are fixed. For ones that change, pass `live_variant`
//! and `live_title`, which replace them unless they are empty. The icon is part
//! of the variant's styles.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Alert {
    #[input(default = "info")]
    variant: &'static str,
    #[input(default = "")]
    title: &'static str,
    /// Replaces `variant` while it is not empty.
    #[input(default = String::new().into())]
    live_variant: Live<String>,
    /// Replaces `title` while it is not empty.
    #[input(default = String::new().into())]
    live_title: Live<String>,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Alert {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-alert");
        match self.shown_variant().as_str() {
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

    fn shown_variant(&self) -> String {
        let live = self.live_variant.get();
        if live.is_empty() {
            self.variant.to_owned()
        } else {
            live
        }
    }

    fn shown_title(&self) -> String {
        let live = self.live_title.get();
        if live.is_empty() {
            self.title.to_owned()
        } else {
            live
        }
    }

    fn role(&self) -> &'static str {
        if self.shown_variant() == "danger" {
            "alert"
        } else {
            "status"
        }
    }
}

fusor::template!("web/components/alert.html");
