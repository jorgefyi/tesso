//! Textarea copied by `tesso add textarea`.
//!
//! Controlled multi-line field. The page owns a `Signal<String>` as `value`;
//! typing writes back into that signal. Pair with Label via matching `id` /
//! `for_id`. Auto-resize is out of scope.

use fusor::prelude::*;
use wasm_bindgen::JsCast;

#[derive(FromInputs)]
pub struct Textarea {
    #[input(default = "")]
    id: &'static str,
    #[input(default = "")]
    name: &'static str,
    #[input(default = "")]
    placeholder: &'static str,
    #[input(default = "4")]
    rows: &'static str,
    #[input]
    value: Signal<String>,
    #[input(default = false)]
    disabled: bool,
    #[input(default = false)]
    invalid: bool,
}

impl Textarea {
    fn id_attr(&self) -> Option<&str> {
        if self.id.is_empty() {
            None
        } else {
            Some(self.id)
        }
    }

    fn name_attr(&self) -> Option<&str> {
        if self.name.is_empty() {
            None
        } else {
            Some(self.name)
        }
    }

    fn placeholder_attr(&self) -> Option<&str> {
        if self.placeholder.is_empty() {
            None
        } else {
            Some(self.placeholder)
        }
    }

    fn aria_invalid(&self) -> Option<&'static str> {
        if self.invalid {
            Some("true")
        } else {
            None
        }
    }

    fn on_input(&self, event: &web_sys::Event) {
        let Some(target) = event.target() else {
            return;
        };
        let Ok(area) = target.dyn_into::<web_sys::HtmlTextAreaElement>() else {
            return;
        };
        self.value.set(area.value());
    }
}

fusor::template!("web/components/textarea.html");
