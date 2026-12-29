//! Separator copied by `tesso add separator`.
//!
//! Horizontal or vertical rule for grouping content. `orientation` is
//! `horizontal` (default) or `vertical`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Separator {
    #[input(default = "horizontal")]
    orientation: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Separator {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-separator");
        match self.orientation {
            "vertical" => out.push_str(" tesso-separator-vertical"),
            _ => out.push_str(" tesso-separator-horizontal"),
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn aria_orientation(&self) -> &'static str {
        if self.orientation == "vertical" {
            "vertical"
        } else {
            "horizontal"
        }
    }
}

fusor::template!("web/components/separator.html");
