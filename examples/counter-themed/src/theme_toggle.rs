//! ThemeToggle copied by `tesso add theme-toggle`.
//!
//! Icon button that toggles `.dark` on `<html>` and persists the choice in
//! `localStorage`. Shows the moon in light mode and the sun in dark mode.
//! `size` is a static string: `sm`, `md` (default), or `lg` — same scale as
//! Button. Depends on Button styles (`tesso add` pulls `button` first). Put
//! the FOUC theme script in `web/index.html` so the first paint matches the
//! stored or OS preference. `class` adds your own classes to the button.

use crate::theme;
use fusor::prelude::*;

#[derive(FromInputs)]
pub struct ThemeToggle {
    #[input(default = "md")]
    size: &'static str,
    #[input(default = "")]
    class: &'static str,
    #[local(init = shared_theme())]
    theme: Signal<String>,
}

/// One signal for every toggle, so they all show the same theme.
fn shared_theme() -> Signal<String> {
    thread_local! {
        static THEME: Signal<String> = signal(theme::current_theme().to_owned());
    }
    THEME.with(Clone::clone)
}

impl ThemeToggle {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-button tesso-button-secondary tesso-theme-toggle");
        match self.size {
            "sm" => out.push_str(" tesso-button-sm"),
            "md" => out.push_str(" tesso-button-md"),
            "lg" => out.push_str(" tesso-button-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn press(&self) {
        let next = if theme::current_theme() == "dark" { "light" } else { "dark" };
        theme::set_theme(next);
        self.theme.set(next.to_owned());
    }

    fn action_label(&self) -> &'static str {
        if self.theme.get() == "dark" {
            "Switch to light"
        } else {
            "Switch to dark"
        }
    }

    fn hide_sun(&self) -> bool {
        self.theme.get() != "dark"
    }

    fn hide_moon(&self) -> bool {
        self.theme.get() == "dark"
    }
}

fusor::template!("web/components/theme_toggle.html");
