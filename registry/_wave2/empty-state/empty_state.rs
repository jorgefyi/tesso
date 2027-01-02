//! EmptyState copied by `tesso add empty-state`.
//!
//! What to show where a list or a page has nothing in it. `title` says what is
//! missing and `description` what to do about it. Use `live_title` and
//! `live_description` for text that follows a signal; they win unless empty.
//!
//! The title is a heading of level 2. Set `level` if the page needs another.
//! A `<template slot="icon">` goes above the title, and a
//! `<template slot="actions">` holds the buttons or links. Other children go
//! between the description and the actions. `class` adds your own classes.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct EmptyState {
    #[input(default = "")]
    title: &'static str,
    #[input(default = String::new().into())]
    live_title: Live<String>,
    #[input(default = "")]
    description: &'static str,
    #[input(default = String::new().into())]
    live_description: Live<String>,
    #[input(default = 2)]
    level: u8,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
}

impl EmptyState {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-empty");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn shown_title(&self) -> String {
        shown(&self.live_title, self.title)
    }

    fn shown_description(&self) -> String {
        shown(&self.live_description, self.description)
    }

    /// Left off at 2, which is what an `<h2>` already is.
    fn aria_level(&self) -> Option<String> {
        (self.level != 2).then(|| self.level.clamp(1, 6).to_string())
    }
}

fn shown(live: &Live<String>, fixed: &str) -> String {
    let live = live.get();
    if live.is_empty() { fixed.to_owned() } else { live }
}

fusor::template!("web/components/empty_state.html");
