//! Sheet copied by `tesso add sheet`.
//!
//! A Dialog on one side of the window. `side` is `end` (default), `start`, or
//! `bottom`, which suits small screens. The other inputs, the footer slot, and
//! the behavior are Dialog's: `open` is a `Signal<bool>` the page owns, the rest
//! of the page is inert, and focus returns to the control that opened it.
//!
//! `size` is the width, or the largest height with `side="bottom"`. `class`
//! adds your own classes to the element around the dialog.

use fusor::prelude::*;

use crate::dialog::Dialog;
use crate::live::Live;

#[derive(FromInputs)]
pub struct Sheet {
    #[input]
    open: Signal<bool>,
    #[input(default = "")]
    title: &'static str,
    #[input(default = "")]
    description: &'static str,
    /// Replaces `title` while it is not empty.
    #[input(default = String::new().into())]
    live_title: Live<String>,
    /// Replaces `description` while it is not empty.
    #[input(default = String::new().into())]
    live_description: Live<String>,
    #[input(default = "end")]
    side: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input(default = true)]
    dismissible: bool,
    #[input(default = "")]
    class: &'static str,
}

impl Sheet {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-sheet");
        match self.side {
            "start" => out.push_str(" tesso-sheet-start"),
            "bottom" => out.push_str(" tesso-sheet-bottom"),
            _ => out.push_str(" tesso-sheet-end"),
        }
        match self.size {
            "sm" => out.push_str(" tesso-sheet-sm"),
            "lg" => out.push_str(" tesso-sheet-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fusor::template!("web/components/sheet.html");
