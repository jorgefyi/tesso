//! Separator copied by `tesso add separator`.
//!
//! Horizontal or vertical rule for grouping content. `orientation` is
//! `horizontal` (default) or `vertical`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Separator {
    #[input(default = "horizontal")]
    orientation: &'static str,
}

impl Separator {
    fn aria_orientation(&self) -> &'static str {
        if self.orientation == "vertical" {
            "vertical"
        } else {
            "horizontal"
        }
    }
}

fusor::template!("web/components/separator.html");
