//! Progress copied by `tesso add progress`.
//!
//! Native `<progress>` bar. The page owns a `Signal<f64>` as `value`, clamped
//! to `0..=max` (`max` defaults to 100). Set `indeterminate` to drop the value
//! attribute, which the browser reports as busy with no known amount. `label`
//! is the accessible name.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Progress {
    #[input]
    value: Signal<f64>,
    #[input(default = 100.0)]
    max: f64,
    #[input(default = "Progress")]
    label: &'static str,
    #[input(default = false)]
    indeterminate: bool,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Progress {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-progress");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn value_attr(&self) -> Option<String> {
        if self.indeterminate {
            None
        } else {
            Some(self.value.get().max(0.0).min(self.max).to_string())
        }
    }

    fn max_attr(&self) -> String {
        self.max.to_string()
    }
}

fusor::template!("web/components/progress.html");
