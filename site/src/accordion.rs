//! Accordion copied by `tesso add accordion`.
//!
//! A list of AccordionItem children that open and close. Each one is a native
//! `<details>`, so the keyboard works and the browser's page search finds
//! closed text and opens it. Set `single` to keep only one item open at a time.
//! `class` adds your own classes to the list.

use std::cell::Cell;

use fusor::prelude::*;

/// The `name` the items share, so the browser opens one at a time.
#[derive(Clone)]
pub(crate) struct AccordionGroup(pub Option<String>);

impl ContextKey for AccordionGroup {
    type Value = AccordionGroup;
}

#[derive(fusor::Inputs)]
pub struct AccordionInputs {
    #[input(default = false)]
    pub single: bool,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Accordion {
    class: &'static str,
}

impl fusor::FromInputs for Accordion {
    type Inputs = AccordionInputs;
    type Error = String;

    fn from_inputs(inputs: AccordionInputs, owner: OwnerHandle) -> Result<Self, String> {
        owner
            .provide::<AccordionGroup>(AccordionGroup(inputs.single.then(next_name)))
            .map_err(|error| error.to_string())?;
        Ok(Self { class: inputs.class })
    }
}

impl Accordion {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-accordion");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }
}

fn next_name() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-accordion-{id}")
}

fusor::template!("web/components/accordion.html");
