//! Theme helpers copied by `tesso add theme-toggle`.
//!
//! Theme is a `.dark` class on `<html>`, persisted in `localStorage`.
//! `web/index.html` should apply the stored choice (or the OS preference) before
//! first paint. `tokens.css` does not read `prefers-color-scheme`.

/// The window, or `None` when the page renders on a server.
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

fn root() -> Option<web_sys::Element> {
    browser_window()?.document()?.document_element()
}

/// The theme currently on `<html>`.
pub fn current_theme() -> &'static str {
    match root() {
        Some(el) if el.class_list().contains("dark") => "dark",
        _ => "light",
    }
}

pub fn set_theme(theme: &str) {
    let Some(el) = root() else {
        return;
    };
    let classes = el.class_list();
    let _ = if theme == "dark" {
        classes.add_1("dark")
    } else {
        classes.remove_1("dark")
    };
    if let Some(storage) = browser_window().and_then(|w| w.local_storage().ok().flatten()) {
        let _ = storage.set_item("theme", theme);
    }
}
