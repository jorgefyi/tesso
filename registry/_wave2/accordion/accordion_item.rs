//! AccordionItem copied by `tesso add accordion`.
//!
//! One section of an Accordion. `title` is the line people press, and the
//! children are what it shows. Use `live_title` for a title that follows a
//! signal; it wins unless empty. Pass a `Signal<bool>` as `open` to start the
//! item open, or to open and close it from your code. It also follows what the
//! reader does. `class` adds your own classes to the item.

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::accordion::AccordionGroup;
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct AccordionItemInputs {
    #[input(default = "")]
    pub title: &'static str,
    #[input(default = String::new().into())]
    pub live_title: Live<String>,
    #[input(default = signal(false))]
    pub open: Signal<bool>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct AccordionItem {
    group: Option<String>,
    title: &'static str,
    live_title: Live<String>,
    open: Signal<bool>,
    class: &'static str,
}

impl fusor::FromInputs for AccordionItem {
    type Inputs = AccordionItemInputs;
    type Error = String;

    fn from_inputs(inputs: AccordionItemInputs, owner: OwnerHandle) -> Result<Self, String> {
        let group = owner
            .context::<AccordionGroup>()
            .ok_or("AccordionItem must be inside an Accordion.")?;
        Ok(Self {
            group: group.0.clone(),
            title: inputs.title,
            live_title: inputs.live_title,
            open: inputs.open,
            class: inputs.class,
        })
    }
}

impl AccordionItem {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-accordion-item");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn group(&self) -> Option<String> {
        self.group.clone()
    }

    fn shown_title(&self) -> String {
        let live = self.live_title.get();
        if live.is_empty() { self.title.to_owned() } else { live }
    }

    /// Runs after the reader, the page search, or another item changed this one.
    fn on_toggle(&self, event: &web_sys::Event) {
        let details = event.target().and_then(|target| target.dyn_into::<web_sys::Element>().ok());
        if let Some(details) = details {
            self.open.set(details.has_attribute("open"));
        }
    }
}

fusor::template!("web/components/accordion_item.html");
