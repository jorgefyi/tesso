//! NavLink copied by `tesso add app-shell`.
//!
//! One page in the navigation of an AppShell. Use `href` for a fixed address, or
//! `live_href` for one that follows a signal; `live_href` wins unless it is
//! empty. Set `router` to let the Fusor router open the page without a full
//! load. Set `current` on the link to the page the reader is on. An icon goes in
//! the `icon` slot, and screen readers skip it. `class` adds your own classes.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct NavLink {
    #[input(default = "")]
    href: &'static str,
    #[input(default = String::new().into())]
    live_href: Live<String>,
    #[input(default = false)]
    router: bool,
    #[input(default = false.into())]
    current: Live<bool>,
    #[input(default = "")]
    class: &'static str,
}

impl NavLink {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-nav-link");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn resolved_href(&self) -> String {
        let live = self.live_href.get();
        if live.is_empty() { self.href.to_owned() } else { live }
    }

    /// The attribute the Fusor router looks for on links it should handle.
    fn router_attr(&self) -> Option<&'static str> {
        self.router.then_some("")
    }

    fn aria_current(&self) -> Option<&'static str> {
        self.current.get().then_some("page")
    }
}

fusor::template!("web/components/nav_link.html");
