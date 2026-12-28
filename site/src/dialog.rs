//! Dialog copied by `tesso add dialog`.
//!
//! `open` is a `Signal<bool>` the page owns. While it is true this module calls
//! `showModal()` on the native `<dialog>`; when it becomes false it calls
//! `close()`. The browser traps focus, renders the dialog in the top layer, and
//! makes the rest of the page inert. When one dialog is opened from another,
//! Escape fires `cancel` on the top dialog only.
//!
//! Fusor has no element ref, so the dialog node is found with
//! `[data-tesso-dialog]` once when `open` becomes true. Safari and Firefox do
//! not focus a button on click, and the browser would restore `<body>` on close,
//! so the last `pointerdown` target is kept as an opener fallback.
//!
//! Opener choice and the inert-background decision live in `dialog_a11y` and are
//! covered by `cargo test`.

use std::cell::{Cell, RefCell};
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::{JsCast, JsValue};

use crate::dialog_a11y::{self, OpenerChoice, OpenerFacts};
use crate::live::Live;

#[derive(fusor::Inputs)]
pub struct DialogInputs {
    pub open: Signal<bool>,
    #[input(default = "")]
    pub title: &'static str,
    #[input(default = "")]
    pub description: &'static str,
    /// Replaces `title` while it is not empty.
    #[input(default = String::new().into())]
    pub live_title: Live<String>,
    /// Replaces `description` while it is not empty.
    #[input(default = String::new().into())]
    pub live_description: Live<String>,
    /// `"sm"`, `"md"`, or `"lg"`.
    #[input(default = "md")]
    pub size: &'static str,
    /// `false` keeps the dialog open on Escape and on a backdrop click. The
    /// Close button and `<form method="dialog">` still close it.
    #[input(default = true)]
    pub dismissible: bool,
    /// Extra classes for the `<dialog>` element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Dialog {
    open: Signal<bool>,
    title: &'static str,
    description: &'static str,
    live_title: Live<String>,
    live_description: Live<String>,
    size: &'static str,
    dismissible: bool,
    class: &'static str,
    instance_id: String,
    title_id: String,
    description_id: String,
    /// Whether the last press began on the backdrop.
    backdrop_press: Cell<bool>,
    /// Whether the browser is closing a dialog that is not dismissible.
    reopen_on_cancel: Cell<bool>,
    _effect: fusor::CleanupEffect,
}

impl fusor::FromInputs for Dialog {
    type Inputs = DialogInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: Self::Inputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        install_pointer_tracker();
        let instance_id = next_instance_id();
        let title_id = format!("{instance_id}-title");
        let description_id = format!("{instance_id}-description");
        let open = inputs.open;
        let watched = open.clone();
        let id_for_effect = instance_id.clone();
        let opener = Rc::new(RefCell::new(None));
        let generation = Rc::new(Cell::new(0u32));
        let effect = fusor::effect_with_cleanup({
            let opener = Rc::clone(&opener);
            let generation = Rc::clone(&generation);
            move || {
                let token = generation.get().wrapping_add(1);
                generation.set(token);
                let opened = Rc::new(Cell::new(false));
                // The previous Session is dropped first, and that closes the dialog.
                if watched.get() {
                    reconcile(Reconcile {
                        id: id_for_effect.clone(),
                        generation: Rc::clone(&generation),
                        token,
                        opener: Rc::clone(&opener),
                        opened: Rc::clone(&opened),
                        deferred: false,
                    });
                }
                Session {
                    id: id_for_effect.clone(),
                    generation: Rc::clone(&generation),
                    token,
                    opener: Rc::clone(&opener),
                    opened,
                }
            }
        });
        Ok(Self {
            open,
            title: inputs.title,
            description: inputs.description,
            live_title: inputs.live_title,
            live_description: inputs.live_description,
            size: inputs.size,
            dismissible: inputs.dismissible,
            class: inputs.class,
            instance_id,
            title_id,
            description_id,
            backdrop_press: Cell::new(false),
            reopen_on_cancel: Cell::new(false),
            _effect: effect,
        })
    }
}

impl Dialog {
    fn close(&self) {
        self.open.set(false);
    }

    fn classes(&self) -> String {
        let mut classes = String::from("tesso-dialog");
        match self.size {
            "sm" => classes.push_str(" tesso-dialog-sm"),
            "md" => classes.push_str(" tesso-dialog-md"),
            "lg" => classes.push_str(" tesso-dialog-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            classes.push(' ');
            classes.push_str(self.class);
        }
        classes
    }

    fn shown_title(&self) -> String {
        let live = self.live_title.get();
        if live.is_empty() {
            self.title.to_owned()
        } else {
            live
        }
    }

    fn shown_description(&self) -> String {
        let live = self.live_description.get();
        if live.is_empty() {
            self.description.to_owned()
        } else {
            live
        }
    }

    fn title_hidden(&self) -> bool {
        self.shown_title().is_empty()
    }

    fn description_hidden(&self) -> bool {
        self.shown_description().is_empty()
    }

    /// `None` removes `aria-labelledby`. An empty title has no heading to name.
    fn labelled_by(&self) -> Option<&str> {
        (!self.title_hidden()).then_some(self.title_id.as_str())
    }

    /// `None` removes `aria-describedby`.
    fn described_by(&self) -> Option<&str> {
        (!self.description_hidden()).then_some(self.description_id.as_str())
    }

    /// A click on the dialog box, outside the panel, is the backdrop.
    /// `::backdrop` itself is not a click target.
    fn targets_dialog(&self, event: &web_sys::Event) -> bool {
        match (event_element(event), find_dialog(&self.instance_id)) {
            (Some(target), Some(dialog)) => same_element(&target, &dialog),
            _ => false,
        }
    }

    fn on_pointer_down(&self, event: &web_sys::Event) {
        self.backdrop_press.set(self.targets_dialog(event));
    }

    /// Selecting text and releasing outside the panel also clicks the dialog,
    /// so the press has to begin on the backdrop too.
    fn on_backdrop_click(&self, event: &web_sys::Event) {
        if !self.dismissible {
            self.backdrop_press.set(false);
            return;
        }
        if self.backdrop_press.replace(false) && self.targets_dialog(event) {
            self.close();
        }
    }

    /// The browser fires `cancel` on the top dialog when that dialog was opened
    /// from a user gesture, and the event can be canceled. `preventDefault`
    /// stops the browser from restoring focus itself. The signal then closes
    /// the dialog and returns focus to the opener.
    ///
    /// Dialogs created with no new user activation share a close-watcher group.
    /// Escape then closes the whole group and `cancel` is not cancelable.
    /// Reopening the lower dialogs would undo that, so this handler does not,
    /// except for a dialog that is not dismissible: `on_native_close` reopens it.
    ///
    /// A file input in the dialog fires its own `cancel`, which bubbles here.
    fn on_cancel(&self, event: &web_sys::Event) {
        if !self.targets_dialog(event) {
            return;
        }
        event.prevent_default();
        if !self.dismissible {
            // Only when the browser closes it anyway. After a prevented cancel no
            // `close` follows, and a flag left behind would reopen the dialog
            // when a `<form method="dialog">` closes it later.
            self.reopen_on_cancel.set(!event.default_prevented());
            return;
        }
        self.close();
    }

    /// `close` arrives late, so the dialog can already be open again.
    fn on_native_close(&self) {
        if self.reopen_on_cancel.replace(false) && !self.dismissible && self.open.get() {
            if let Some(dialog) = find_dialog(&self.instance_id) {
                let _ = dialog.show_modal();
            }
            return;
        }
        if !dialog_is_open(&self.instance_id) {
            self.close();
        }
    }
}

fusor::template!("web/components/dialog.html");

struct Session {
    id: String,
    generation: Rc<Cell<u32>>,
    token: u32,
    opener: Rc<RefCell<Option<web_sys::Element>>>,
    opened: Rc<Cell<bool>>,
}

impl Drop for Session {
    fn drop(&mut self) {
        if self.generation.get() == self.token {
            self.generation.set(self.token.wrapping_add(1));
        }
        if self.opened.replace(false) {
            dismiss(&self.id, &self.opener);
        }
    }
}

struct Reconcile {
    id: String,
    generation: Rc<Cell<u32>>,
    token: u32,
    opener: Rc<RefCell<Option<web_sys::Element>>>,
    opened: Rc<Cell<bool>>,
    deferred: bool,
}

fn reconcile(task: Reconcile) {
    if task.generation.get() != task.token {
        return;
    }
    let Some(dialog) = find_dialog(&task.id) else {
        if !task.deferred {
            defer_reconcile(task);
        }
        return;
    };
    if dialog.open() {
        return;
    }
    remember_opener(&task.id, &task.opener);
    if dialog.show_modal().is_err() {
        if !task.deferred {
            defer_reconcile(task);
        }
        return;
    }
    task.opened.set(true);
    let id = task.id.clone();
    with_stack(|stack| stack.open(id));
    sync_scroll_lock();
}

fn defer_reconcile(task: Reconcile) {
    defer(move || {
        reconcile(Reconcile {
            deferred: true,
            ..task
        });
    });
}

fn dismiss(id: &str, opener: &RefCell<Option<web_sys::Element>>) {
    if let Some(dialog) = find_dialog(id) {
        if dialog.open() {
            dialog.close();
        }
    }
    with_stack(|stack| stack.close(id));
    restore_focus(opener);
    sync_scroll_lock();
}

/// `None` outside the browser, where calling `web_sys::window()` panics.
fn browser_window() -> Option<web_sys::Window> {
    #[cfg(target_arch = "wasm32")]
    {
        web_sys::window()
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        None
    }
}

fn dialog_is_open(id: &str) -> bool {
    find_dialog(id).is_some_and(|dialog| dialog.open())
}

fn next_instance_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    NEXT.with(|next| {
        let id = next.get();
        next.set(id + 1);
        format!("tesso-dialog-{id}")
    })
}

thread_local! {
    static STACK: RefCell<dialog_a11y::ModalStack> = const { RefCell::new(dialog_a11y::ModalStack::new()) };
}

fn with_stack<T>(apply: impl FnOnce(&mut dialog_a11y::ModalStack) -> T) -> T {
    STACK.with(|stack| apply(&mut stack.borrow_mut()))
}

fn sync_scroll_lock() {
    let inert = with_stack(|stack| stack.background_inert());
    let Some(root) = browser_window()
        .and_then(|window| window.document())
        .and_then(|document| document.document_element())
    else {
        return;
    };
    let classes = root.class_list();
    if inert {
        let _ = classes.add_1("tesso-dialog-open");
    } else {
        let _ = classes.remove_1("tesso-dialog-open");
    }
}

thread_local! {
    static POINTER_OPENER: RefCell<Option<web_sys::Element>> = const { RefCell::new(None) };
}

fn install_pointer_tracker() {
    thread_local! {
        static INSTALLED: Cell<bool> = const { Cell::new(false) };
    }
    if INSTALLED.with(|installed| installed.replace(true)) {
        return;
    }
    let Some(document) = browser_window().and_then(|window| window.document()) else {
        INSTALLED.with(|installed| installed.set(false));
        return;
    };
    let closure = Closure::wrap(Box::new(|event: web_sys::Event| {
        record_pointer_target(&event);
    }) as Box<dyn Fn(web_sys::Event)>);
    if document
        .add_event_listener_with_callback_and_bool(
            "pointerdown",
            closure.as_ref().unchecked_ref(),
            true,
        )
        .is_ok()
    {
        closure.forget();
    } else {
        INSTALLED.with(|installed| installed.set(false));
    }
}

fn record_pointer_target(event: &web_sys::Event) {
    let Some(element) = event_element(event) else {
        return;
    };
    let Some(control) = opener_control(&element) else {
        return;
    };
    POINTER_OPENER.with(|slot| *slot.borrow_mut() = Some(control));
}

fn opener_control(start: &web_sys::Element) -> Option<web_sys::Element> {
    let mut current = Some(start.clone());
    while let Some(element) = current {
        if is_opener_control(&element) {
            return Some(element);
        }
        current = element.parent_element();
    }
    None
}

fn is_opener_control(element: &web_sys::Element) -> bool {
    let tag = element.tag_name().to_ascii_lowercase();
    match tag.as_str() {
        "button" | "a" | "input" | "select" | "textarea" => true,
        _ => element
            .get_attribute("tabindex")
            .and_then(|value| value.parse::<i32>().ok())
            .is_some_and(|index| index >= 0),
    }
}

fn remember_opener(id: &str, slot: &RefCell<Option<web_sys::Element>>) {
    let active = active_element();
    let pointer = POINTER_OPENER.with(|slot| slot.borrow().clone());
    let picked = dialog_a11y::choose_opener(
        active.as_ref().map(|element| facts(element, id)),
        pointer.as_ref().map(|element| facts(element, id)),
    );
    *slot.borrow_mut() = match picked {
        OpenerChoice::Active => active,
        OpenerChoice::Pointer => pointer,
        OpenerChoice::None => None,
    };
}

fn facts(element: &web_sys::Element, id: &str) -> OpenerFacts {
    let node: &web_sys::Node = element.unchecked_ref();
    let tag = element.tag_name().to_ascii_lowercase();
    let inside = find_dialog(id).is_some_and(|dialog| {
        let root: &web_sys::Node = dialog.unchecked_ref();
        root.contains(Some(node))
    });
    OpenerFacts {
        connected: node.is_connected(),
        inside_dialog: inside,
        is_body_or_html: tag == "body" || tag == "html",
    }
}

fn restore_focus(slot: &RefCell<Option<web_sys::Element>>) {
    let Some(element) = slot.borrow_mut().take() else {
        return;
    };
    // `close()` moves focus after the close event, back to whatever was focused
    // at `showModal()`. Restore on the next turn so that move does not win.
    defer(move || {
        if let Some(html) = element.dyn_ref::<web_sys::HtmlElement>() {
            let _ = html.focus();
        }
    });
}

fn find_dialog(id: &str) -> Option<web_sys::HtmlDialogElement> {
    let element = browser_window()?
        .document()?
        .query_selector(&format!("[data-tesso-dialog=\"{id}\"]"))
        .ok()
        .flatten()?;
    element.dyn_into::<web_sys::HtmlDialogElement>().ok()
}

fn active_element() -> Option<web_sys::Element> {
    browser_window()?.document()?.active_element()
}

fn event_element(event: &web_sys::Event) -> Option<web_sys::Element> {
    let target = event.target()?;
    if let Some(element) = target.dyn_ref::<web_sys::Element>() {
        return Some(element.clone());
    }
    target.dyn_ref::<web_sys::Node>()?.parent_element()
}

fn same_element(left: &web_sys::Element, right: &web_sys::Element) -> bool {
    let left: &JsValue = left.as_ref();
    let right: &JsValue = right.as_ref();
    left == right
}

fn defer(work: impl FnOnce() + 'static) {
    let Some(window) = browser_window() else {
        return;
    };
    let closure = Closure::once(work);
    if window
        .set_timeout_with_callback_and_timeout_and_arguments_0(closure.as_ref().unchecked_ref(), 0)
        .is_ok()
    {
        closure.forget();
    }
}
