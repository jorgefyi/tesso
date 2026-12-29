//! Link copied by `tesso add link`.
//!
//! Styled anchor for inline and standalone navigation. `variant` is `default`
//! or `muted`. Set `external` to open in a new tab with `rel="noreferrer"`
//! and a visually hidden "(opens in a new tab)" note. Use Button for actions
//! that do not navigate.
//!
//! Use `href` for a fixed address, or `live_href` for one that follows a signal.
//! `live_href` wins unless it is empty. Set `router` to let the Fusor router
//! handle the click without a page load; `external` links ignore it. Set
//! `current` on the link to the page the reader is on. `class` adds your own
//! classes to the anchor.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Link {
    #[input(default = "")]
    href: &'static str,
    #[input(default = String::new().into())]
    live_href: Live<String>,
    #[input(default = "default")]
    variant: &'static str,
    #[input(default = false)]
    external: bool,
    #[input(default = false)]
    router: bool,
    #[input(default = false.into())]
    current: Live<bool>,
    #[input(default = "")]
    class: &'static str,
}

impl Link {
    fn resolved_href(&self) -> String {
        let live = self.live_href.get();
        if !live.is_empty() {
            live
        } else {
            self.href.to_owned()
        }
    }

    fn classes(&self) -> String {
        let mut out = String::from("tesso-link");
        match self.variant {
            "muted" => out.push_str(" tesso-link-muted"),
            _ => {}
        }
        if self.current.get() {
            out.push_str(" tesso-link-current");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    /// The attribute the Fusor router looks for on links it should handle.
    fn router_attr(&self) -> Option<&'static str> {
        (self.router && !self.external).then_some("")
    }

    fn aria_current(&self) -> Option<&'static str> {
        self.current.get().then_some("page")
    }

    fn target(&self) -> Option<&'static str> {
        if self.external { Some("_blank") } else { None }
    }

    fn rel(&self) -> Option<&'static str> {
        if self.external { Some("noreferrer") } else { None }
    }
}

fusor::template!("web/components/link.html");
