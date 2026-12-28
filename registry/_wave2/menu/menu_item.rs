//! MenuItem copied by `tesso add menu`.
//!
//! One action in a Menu. Pressing it closes the menu, gives focus back to the
//! menu's button, and then runs `on_press`, so a Dialog opened from an item
//! returns focus to that button when it closes. Set `variant="danger"` for an
//! action that deletes something. `class` adds your own classes to the item.

use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;

use crate::live::Live;

#[derive(FromInputs)]
pub struct MenuItem {
    #[input]
    on_press: Rc<dyn Fn()>,
    #[input(default = "default")]
    variant: &'static str,
    #[input(default = false.into())]
    disabled: Live<bool>,
    #[input(default = "")]
    class: &'static str,
}

impl MenuItem {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-menu-item");
        match self.variant {
            "danger" => out.push_str(" tesso-menu-item-danger"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn press(&self, event: &web_sys::Event) {
        let list = event
            .target()
            .and_then(|target| target.dyn_into::<web_sys::Element>().ok())
            .and_then(|target| target.closest("[role=\"menu\"]").ok().flatten())
            .and_then(|list| list.dyn_into::<web_sys::HtmlElement>().ok());
        if let Some(list) = list {
            let _ = list.hide_popover();
        }
        (self.on_press)();
    }
}

fusor::template!("web/components/menu_item.html");
