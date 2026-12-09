//! Badge copied by `tesso add badge`.
//!
//! Compact status label. Variants: `default`, `secondary`, `outline`, `danger`.
//! Not interactive — use Button or a link for actions.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Badge {
    #[input(default = "default")]
    variant: &'static str,
}

fusor::template!("web/components/badge.html");
