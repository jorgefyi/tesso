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
}

fusor::template!("web/components/card.html");
