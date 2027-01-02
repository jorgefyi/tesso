//! NavGroup copied by `tesso add app-shell`.
//!
//! NavLinks under a heading. `label` is the heading, and the name of the group
//! for screen readers. `class` adds your own classes to the group.

use std::cell::Cell;

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct NavGroup {
    #[input]
    label: &'static str,
    #[input(default = "")]
    class: &'static str,
    #[local(init = next_id())]
    id: String,
}

impl NavGroup {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-nav-group");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-nav-group-{id}")
}

fusor::template!("web/components/nav_group.html");
