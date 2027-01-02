//! Card copied by `tesso add card`.
//!
//! `title` and `description` are static strings (`title="Shift"`). An empty
//! string hides that line. For text that changes, pass `live_title` and
//! `live_description`, which replace them unless they are empty. The body is
//! the default `<Children>` slot. A `<template slot="footer">` fills
//! `<Children name="footer">`.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Card {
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
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl Card {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-card");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn shown_title(&self) -> String {
        let live = self.live_title.get();
        if live.is_empty() {
            self.title.to_owned()
        } else {
            live
        }
    }

    fn shown_description(&self) -> String {
        let live = self.live_description.get();
        if live.is_empty() {
            self.description.to_owned()
        } else {
            live
        }
    }

    fn header_hidden(&self) -> bool {
        self.shown_title().is_empty() && self.shown_description().is_empty()
    }
}

fusor::template!("web/components/card.html");
