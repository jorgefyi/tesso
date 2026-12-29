//! Card copied by `tesso add card`.
//!
//! `title` and `description` are static strings (`title="Shift"`). An empty
//! string hides that line. The body is the default `<Children>` slot. A
//! `<template slot="footer">` fills `<Children name="footer">`.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Card {
    #[input(default = "")]
    title: &'static str,
    #[input(default = "")]
    description: &'static str,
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
}

fusor::template!("web/components/card.html");
