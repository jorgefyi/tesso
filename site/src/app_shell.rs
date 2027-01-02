//! AppShell copied by `tesso add app-shell`.
//!
//! The frame of an app: a sidebar with the brand, the navigation, and a footer,
//! and the page beside it. The slots are `brand`, `nav`, and `footer`, and the
//! children are the page. Put NavLink and NavGroup in `nav`. `label` names the
//! navigation, and `class` adds your own classes to the root.
//!
//! In a narrow shell the sidebar becomes a top bar with a button that opens the
//! navigation as a modal panel. Picking a link closes it, and so do Escape and a
//! press outside. A slot can be placed only once, so both layouts are the same
//! `<dialog>`: the CSS shows it as part of the sidebar when there is room, and it
//! has no role then.
//!
//! Fusor has no element ref, so elements are found by id.

use std::cell::{Cell, RefCell};

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

#[derive(FromInputs)]
pub struct AppShell {
    #[input(default = "Main")]
    label: &'static str,
    #[input(default = "")]
    class: &'static str,
    #[local(init = next_id())]
    id: String,
    #[local(init = signal(false))]
    open: Signal<bool>,
    /// Whether the last press began on the backdrop.
    #[local(init = Cell::new(false))]
    backdrop_press: Cell<bool>,
    #[local(init = RefCell::new(None))]
    resize: RefCell<Option<ResizeListener>>,
}

impl AppShell {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-shell");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn main_id(&self) -> String {
        format!("{}-main", self.id)
    }

    fn main_href(&self) -> String {
        format!("#{}-main", self.id)
    }

    fn menu_id(&self) -> String {
        format!("{}-menu", self.id)
    }

    fn toggle_id(&self) -> String {
        format!("{}-toggle", self.id)
    }

    fn aria_expanded(&self) -> &'static str {
        if self.open.get() { "true" } else { "false" }
    }

    /// Part of the sidebar is not a dialog.
    fn menu_role(&self) -> &'static str {
        if self.open.get() { "dialog" } else { "none" }
    }

    fn menu_label(&self) -> Option<&'static str> {
        self.open.get().then_some("Menu")
    }

    /// Moves focus without adding to the history.
    fn skip(&self, event: &web_sys::Event) {
        if let Some(main) = find(&self.main_id()) {
            event.prevent_default();
            let _ = main.focus();
            main.scroll_into_view();
        }
    }

    fn menu(&self) -> Option<web_sys::HtmlDialogElement> {
        find(&self.menu_id())?.dyn_into().ok()
    }

    fn open_menu(&self) {
        let (Some(menu), Some(toggle)) = (self.menu(), find(&self.toggle_id())) else {
            return;
        };
        // Safari does not focus a pressed button, and closing gives focus back to what had it.
        let _ = toggle.focus();
        self.open.set(true);
        if menu.show_modal().is_err() {
            self.open.set(false);
            return;
        }
        // The button goes away when the sidebar has room again.
        *self.resize.borrow_mut() = ResizeListener::new(move || {
            if toggle.offset_width() == 0 {
                menu.close();
            }
        });
    }

    fn close_menu(&self) {
        if let Some(menu) = self.menu() {
            menu.close();
        }
    }

    /// `close` arrives late, so the menu can already be open again.
    fn on_close(&self) {
        if !self.menu().is_some_and(|menu| menu.open()) {
            self.open.set(false);
            self.resize.take();
        }
    }

    /// The dialog fills the window, and the panel is inside it.
    fn is_backdrop(&self, event: &web_sys::Event) -> bool {
        event_element(event).is_some_and(|target| target.id() == self.menu_id())
    }

    fn on_pointer_down(&self, event: &web_sys::Event) {
        self.backdrop_press.set(self.is_backdrop(event));
    }

    fn on_click(&self, event: &web_sys::Event) {
        let on_backdrop = self.backdrop_press.replace(false) && self.is_backdrop(event);
        if self.open.get() && (on_backdrop || leaves_page(event)) {
            self.close_menu();
        }
    }
}

struct ResizeListener {
    window: web_sys::Window,
    closure: Closure<dyn Fn()>,
}

impl ResizeListener {
    fn new(action: impl Fn() + 'static) -> Option<Self> {
        let window = browser_window()?;
        let closure = Closure::<dyn Fn()>::new(action);
        window.add_event_listener_with_callback("resize", closure.as_ref().unchecked_ref()).ok()?;
        Some(Self { window, closure })
    }
}

impl Drop for ResizeListener {
    fn drop(&mut self) {
        let _ = self.window.remove_event_listener_with_callback("resize", self.closure.as_ref().unchecked_ref());
    }
}

/// Whether the click follows a link in this window. Ctrl+click and the like open another one.
fn leaves_page(event: &web_sys::Event) -> bool {
    let modified = event
        .dyn_ref::<web_sys::MouseEvent>()
        .is_some_and(|event| event.ctrl_key() || event.meta_key() || event.shift_key() || event.alt_key());
    !modified
        && event_element(event)
            .and_then(|target| target.closest("a[href]").ok().flatten())
            .is_some_and(|link| link.get_attribute("target").is_none_or(|target| target != "_blank"))
}

fn event_element(event: &web_sys::Event) -> Option<web_sys::Element> {
    event.target()?.dyn_into().ok()
}

/// `None` outside a browser, where `web_sys::window` panics.
fn browser_window() -> Option<web_sys::Window> {
    if cfg!(target_arch = "wasm32") { web_sys::window() } else { None }
}

fn find(id: &str) -> Option<web_sys::HtmlElement> {
    browser_window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

fn next_id() -> String {
    thread_local! {
        static NEXT: Cell<u32> = const { Cell::new(1) };
    }
    let id = NEXT.with(|next| next.replace(next.get() + 1));
    format!("tesso-shell-{id}")
}

fusor::template!("web/components/app_shell.html");
