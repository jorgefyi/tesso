//! ComboboxOption copied by `tesso add combobox`.
//!
//! One choice in a Combobox. `value` is what the Combobox stores. `label` is
//! the text the input shows and filters by; without it, that is the value. The
//! children are what the list shows.

use std::cell::Cell;
use std::rc::Rc;

use fusor::prelude::*;

use crate::combobox::{ComboboxContext, matches_query};
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct ComboboxOptionInputs {
    pub value: Live<String>,
    #[input(default = String::new().into())]
    pub label: Live<String>,
    #[input(default = false.into())]
    pub disabled: Live<bool>,
    #[input(default = "")]
    pub class: &'static str,
}

pub struct ComboboxOption {
    ctx: Rc<ComboboxContext>,
    id: String,
    value: Live<String>,
    label: Live<String>,
    disabled: Live<bool>,
    class: &'static str,
    _listed: Listed,
}

/// Has the Combobox count its options again when one comes or goes.
struct Listed(Rc<dyn Fn()>);

impl Listed {
    fn new(recount: Rc<dyn Fn()>) -> Self {
        recount();
        Self(recount)
    }
}

impl Drop for Listed {
    fn drop(&mut self) {
        (self.0)();
    }
}

impl fusor::FromInputs for ComboboxOption {
    type Inputs = ComboboxOptionInputs;
    type Error = String;

    fn from_inputs(inputs: ComboboxOptionInputs, owner: OwnerHandle) -> Result<Self, String> {
        let ctx = owner
            .context::<ComboboxContext>()
            .ok_or("ComboboxOption must be inside a Combobox.")?;
        Ok(Self {
            _listed: Listed::new(Rc::clone(&ctx.recount)),
            ctx,
            id: next_id(),
            value: inputs.value,
            label: inputs.label,
            disabled: inputs.disabled,
            class: inputs.class,
        })
    }
}

impl ComboboxOption {
    fn classes(&self) -> String {
        let mut classes = String::from("tesso-combobox-option");
        if self.is_active() {
            classes.push_str(" tesso-combobox-option-active");
        }
        if !self.class.is_empty() {
            classes.push(' ');
            classes.push_str(self.class);
        }
        classes
    }

    fn resolved_label(&self) -> String {
        let label = self.label.get();
        if label.is_empty() { self.value.get() } else { label }
    }

    fn hidden(&self) -> bool {
        self.ctx.filtering.get() && !matches_query(&self.resolved_label(), &self.ctx.query.get())
    }

    fn aria_selected(&self) -> &'static str {
        if self.ctx.value.get() == self.value.get() { "true" } else { "false" }
    }

    fn aria_disabled(&self) -> Option<&'static str> {
        self.disabled.get().then_some("true")
    }

    fn is_active(&self) -> bool {
        self.ctx.active_id.get() == self.id
    }

    /// Keeps focus in the input, so the list is still open for the click.
    fn on_pointerdown(&self, event: &web_sys::Event) {
        event.prevent_default();
    }

    fn on_click(&self) {
        if !self.disabled.get() {
            (self.ctx.select)(self.value.get(), self.resolved_label());
        }
    }

    fn on_mouseenter(&self) {
        if !self.disabled.get() && !self.ctx.by_key.get() {
            self.ctx.active_id.set(self.id.clone());
        }
    }
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-combobox-opt-{id}")
}

fusor::template!("web/components/combobox_option.html");
