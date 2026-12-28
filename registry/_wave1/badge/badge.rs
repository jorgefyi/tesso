//! Badge copied by `tesso add badge`.
//!
//! Compact status label. Variants: `default`, `secondary`, `outline`,
//! `success`, `warning`, `info`, `danger`. Not interactive — use Button or a
//! link for actions.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Badge {
    #[input(default = "default")]
    variant: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Badge {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-badge");
        match self.variant {
            "default" => out.push_str(" tesso-badge-default"),
            "secondary" => out.push_str(" tesso-badge-secondary"),
            "outline" => out.push_str(" tesso-badge-outline"),
            "success" => out.push_str(" tesso-badge-success"),
            "warning" => out.push_str(" tesso-badge-warning"),
            "info" => out.push_str(" tesso-badge-info"),
            "danger" => out.push_str(" tesso-badge-danger"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/badge.html");
