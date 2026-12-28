//! Button copied by `tesso add button`.
//!
//! Fusor component tags do not accept `on:click` (that attribute is only for
//! native elements, and the name is not a snake_case input). The page passes
//! an `on_press` callback instead. `variant` and `size` are static strings.
//! Omit them and they default to `primary` and `md`.
//! `disabled` is a `Live<bool>`, so it can follow a signal.
//! `type_name` is the native `type`. Set it to `submit` to submit the form the
//! button is in, and handle that in the form's `on:submit`.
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
    #[input(default = no_press())]
    on_press: Rc<dyn Fn()>,
}

fn no_press() -> Rc<dyn Fn()> {
    Rc::new(|| {})
}

impl Button {
    fn press(&self) {
        (self.on_press)();
    }
}

fusor::template!("web/components/button.html");
