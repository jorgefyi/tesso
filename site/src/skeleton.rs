//! Skeleton copied by `tesso add skeleton`.
//!
//! CSS pulse placeholder for content that is still loading. `shape` is `text`
//! (default, one line), `rect`, or `circle`. `width` and `height` take any CSS
//! length and override the shape's size. Skeletons are `aria-hidden`; mark the
//! loading region with `aria-busy="true"` or pair it with a Spinner label. The
//! pulse stops when `prefers-reduced-motion: reduce`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Skeleton {
    #[input(default = "text")]
    shape: &'static str,
    #[input(default = "")]
    width: &'static str,
    #[input(default = "")]
    height: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Skeleton {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-skeleton");
        match self.shape {
            "text" => out.push_str(" tesso-skeleton-text"),
            "rect" => out.push_str(" tesso-skeleton-rect"),
            "circle" => out.push_str(" tesso-skeleton-circle"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn style(&self) -> Option<String> {
        let mut parts = Vec::new();
        if !self.width.is_empty() {
            parts.push(format!("width: {}", self.width));
        }
        if !self.height.is_empty() {
            parts.push(format!("height: {}", self.height));
        }
        if parts.is_empty() {
            None
        } else {
            Some(parts.join("; "))
        }
    }
}

fusor::template!("web/components/skeleton.html");
