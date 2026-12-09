//! Link copied by `tesso add link`.
//!
//! Styled anchor for inline and standalone navigation. `variant` is `default`
//! or `muted`. Set `external` to open in a new tab with `rel="noreferrer"`
//! and a visually hidden "(opens in a new tab)" note. Use Button for actions
//! that do not navigate.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Link {
    #[input]
    href: &'static str,
    #[input(default = "default")]
    variant: &'static str,
    #[input(default = false)]
    external: bool,
}

impl Link {
    fn target(&self) -> Option<&'static str> {
        if self.external { Some("_blank") } else { None }
    }

    fn rel(&self) -> Option<&'static str> {
        if self.external { Some("noreferrer") } else { None }
    }
}

fusor::template!("web/components/link.html");
