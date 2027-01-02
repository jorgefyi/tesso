//! Icon copied by `tesso add icon`.
//!
//! One of the Lucide icons in the component's CSS, in the color of the text
//! around it. `name` is the icon's Lucide name, such as `check`. `size` is
//! `sm`, `md` (default), or `lg`.
//!
//! Screen readers skip it, because the text beside it says the same. Set
//! `label` when the icon stands alone and means something.
//!
//! To add an icon, write a rule that sets `--icon` on `.tesso-icon-<name>`. A
//! name without a rule shows a solid square. `class` adds your own classes.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Icon {
    #[input]
    name: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input(default = "")]
    label: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Icon {
    fn classes(&self) -> String {
        let mut out = format!("tesso-icon tesso-icon-{}", self.name);
        match self.size {
            "sm" => out.push_str(" tesso-icon-sm"),
            "lg" => out.push_str(" tesso-icon-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn role(&self) -> Option<&'static str> {
        (!self.label.is_empty()).then_some("img")
    }

    fn aria_label(&self) -> Option<&'static str> {
        (!self.label.is_empty()).then_some(self.label)
    }

    fn aria_hidden(&self) -> Option<&'static str> {
        self.label.is_empty().then_some("true")
    }
}

fusor::template!("web/components/icon.html");
