//! Spinner copied by `tesso add spinner`.
//!
//! CSS-only loading indicator. `size` is `sm`, `md` (default), or `lg`.
//! `label` is the accessible name (visually hidden). Animation pauses when
//! `prefers-reduced-motion: reduce`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Spinner {
    #[input(default = "md")]
    size: &'static str,
    #[input(default = "Loading")]
    label: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Spinner {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-spinner");
        match self.size {
            "sm" => out.push_str(" tesso-spinner-sm"),
            "md" => out.push_str(" tesso-spinner-md"),
            "lg" => out.push_str(" tesso-spinner-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/spinner.html");
