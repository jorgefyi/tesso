//! Button copied by `tesso add button`.
//!
//! Fusor component tags do not accept `on:click` (that attribute is only for
//! native elements, and the name is not a snake_case input). The page passes
//! an `on_press` callback instead. `variant` and `size` are static strings.
//! Omit them and they default to `primary` and `md`.
//! `disabled` is a `Live<bool>`, so it can follow a signal.
//! `type_name` is the native `type`. Set it to `submit` to submit the form the
//! button is in, and handle that in the form's `on:submit`.
//! `loading` is a `Live<bool>` too. It shows a spinner and ignores presses,
//! including form submits, but the button keeps keyboard focus.
//! `label` is for a button that shows only an icon. It names the button for
//! screen readers and makes it square.
//! `class` adds your own classes to the button.
//!
//! Variants: primary, secondary, quiet, danger.
//! Sizes: sm, md, lg.

use std::rc::Rc;

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Button {
    #[input(default = "primary")]
    variant: &'static str,
    #[input(default = "md")]
    size: &'static str,
    #[input(default = "button")]
    type_name: &'static str,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[input(default = false.into())]
    loading: Live<bool>,
    #[input(default = "")]
    label: &'static str,
    #[input(default = "")]
    class: &'static str,
    #[input(default = no_press())]
    on_press: Rc<dyn Fn()>,
}

fn no_press() -> Rc<dyn Fn()> {
    Rc::new(|| {})
}

impl Button {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-button");
        match self.variant {
            "primary" => out.push_str(" tesso-button-primary"),
            "secondary" => out.push_str(" tesso-button-secondary"),
            "quiet" => out.push_str(" tesso-button-quiet"),
            "danger" => out.push_str(" tesso-button-danger"),
            _ => {}
        }
        match self.size {
            "sm" => out.push_str(" tesso-button-sm"),
            "md" => out.push_str(" tesso-button-md"),
            "lg" => out.push_str(" tesso-button-lg"),
            _ => {}
        }
        if !self.label.is_empty() {
            out.push_str(" tesso-button-icon");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn aria_label(&self) -> Option<&'static str> {
        (!self.label.is_empty()).then_some(self.label)
    }

    fn aria_busy(&self) -> Option<&'static str> {
        self.loading.get().then_some("true")
    }

    fn aria_disabled(&self) -> Option<&'static str> {
        self.loading.get().then_some("true")
    }

    /// A loading button is not natively disabled, so its click has to be
    /// canceled or a submit button would still submit the form.
    fn press(&self, event: &web_sys::Event) {
        if self.disabled.get() || self.loading.get() {
            event.prevent_default();
            return;
        }
        (self.on_press)();
    }
}

fusor::template!("web/components/button.html");
