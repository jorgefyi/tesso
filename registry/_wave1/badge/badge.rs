//! Badge copied by `tesso add badge`.
//!
//! Compact status label. Variants: `default`, `secondary`, `outline`,
//! `success`, `warning`, `info`, `danger`. Not interactive — use Button or a
//! link for actions.
//!
//! `variant` is fixed. For one that changes, pass `live_variant`, which replaces
//! it unless it is empty.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Badge {
    #[input(default = "default")]
    variant: &'static str,
    /// Replaces `variant` while it is not empty.
    #[input(default = String::new().into())]
    live_variant: Live<String>,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Badge {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-badge");
        match self.shown_variant().as_str() {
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

    fn shown_variant(&self) -> String {
        let live = self.live_variant.get();
        if live.is_empty() {
            self.variant.to_owned()
        } else {
            live
        }
    }
}

fusor::template!("web/components/badge.html");
