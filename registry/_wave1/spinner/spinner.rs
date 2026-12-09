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
}

fusor::template!("web/components/spinner.html");
