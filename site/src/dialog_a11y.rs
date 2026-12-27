//! Opener and inert-background decisions for Dialog. No browser types live here, so
//! `cargo test` can exercise the behavior the DOM glue in `dialog.rs` applies.
//!
//! The browser's modal `<dialog>` traps focus, renders in the top layer, and
//! makes the rest of the page inert. This module decides which element
//! opened a dialog, and whether the page behind is inert.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct OpenerFacts {
    pub connected: bool,
    pub inside_dialog: bool,
    pub is_body_or_html: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OpenerChoice {
    Active,
    Pointer,
    None,
}

#[derive(Debug, Default)]
pub struct ModalStack {
    open: Vec<String>,
}

impl ModalStack {
    pub const fn new() -> Self {
        Self { open: Vec::new() }
    }

    /// Push `id` if it is not already open. A second open does not stack it twice.
    pub fn open(&mut self, id: impl Into<String>) {
        let id = id.into();
        if !self.is_open(&id) {
            self.open.push(id);
        }
    }

    pub fn close(&mut self, id: &str) {
        self.open.retain(|existing| existing != id);
    }

    pub fn is_open(&self, id: &str) -> bool {
        self.open.iter().any(|existing| existing == id)
    }

    pub fn background_inert(&self) -> bool {
        !self.open.is_empty()
    }
}

fn usable(facts: &OpenerFacts) -> bool {
    facts.connected && !facts.inside_dialog && !facts.is_body_or_html
}

/// Prefer the focused control. Safari and Firefox leave focus on `<body>` after
/// a click, so the pointer target is the fallback.
pub fn choose_opener(active: Option<OpenerFacts>, pointer: Option<OpenerFacts>) -> OpenerChoice {
    if active.as_ref().is_some_and(usable) {
        OpenerChoice::Active
    } else if pointer.as_ref().is_some_and(usable) {
        OpenerChoice::Pointer
    } else {
        OpenerChoice::None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn control() -> OpenerFacts {
        OpenerFacts {
            connected: true,
            inside_dialog: false,
            is_body_or_html: false,
        }
    }

    #[test]
    fn pointer_opener_when_the_active_element_is_body() {
        let body = OpenerFacts {
            connected: true,
            inside_dialog: false,
            is_body_or_html: true,
        };
        assert_eq!(
            choose_opener(Some(body), Some(control())),
            OpenerChoice::Pointer
        );
    }

    #[test]
    fn background_is_inert_while_any_dialog_is_open() {
        let mut stack = ModalStack::new();
        assert!(!stack.background_inert());
        stack.open("reset");
        assert!(stack.background_inert());
        stack.open("details");
        stack.close("reset");
        assert!(stack.is_open("details"));
        assert!(stack.background_inert());
        stack.close("details");
        assert!(!stack.background_inert());
    }

    #[test]
    fn a_real_focused_control_wins_over_the_pointer_target() {
        assert_eq!(
            choose_opener(Some(control()), Some(control())),
            OpenerChoice::Active
        );
    }

    #[test]
    fn an_opener_inside_the_dialog_or_disconnected_is_skipped() {
        let inside = OpenerFacts {
            connected: true,
            inside_dialog: true,
            is_body_or_html: false,
        };
        let gone = OpenerFacts {
            connected: false,
            inside_dialog: false,
            is_body_or_html: false,
        };
        assert_eq!(
            choose_opener(Some(inside), Some(control())),
            OpenerChoice::Pointer
        );
        assert_eq!(
            choose_opener(Some(gone), Some(control())),
            OpenerChoice::Pointer
        );
        assert_eq!(choose_opener(Some(inside), Some(gone)), OpenerChoice::None);
        assert_eq!(choose_opener(None, None), OpenerChoice::None);
    }

    #[test]
    fn opening_the_same_dialog_twice_does_not_stack_it_twice() {
        let mut stack = ModalStack::new();
        stack.open("reset");
        stack.open("reset");
        stack.close("reset");
        assert!(!stack.background_inert());
    }
}
