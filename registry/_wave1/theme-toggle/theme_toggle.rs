//! ThemeToggle copied by `tesso add theme-toggle`.
//!
//! Icon button that toggles `.dark` on `<html>` and persists the choice in
//! `localStorage`. Shows the moon in light mode and the sun in dark mode.
//! `size` is a static string: `sm`, `md` (default), or `lg` — same scale as
//! Button. Depends on Button styles (`tesso add` pulls `button` first). Put
//! the FOUC theme script in `web/index.html` so the first paint matches the
//! stored or OS preference.

use crate::theme;
use fusor::prelude::*;

#[derive(FromInputs)]
pub struct ThemeToggle {
    #[input(default = "md")]
    size: &'static str,
    #[local(init = signal(theme::current_theme().to_owned()))]
    theme: Signal<String>,
}

impl ThemeToggle {
    fn press(&self) {
        if self.theme.get() == "dark" {
            theme::set_theme("light");
            self.theme.set("light".to_owned());
        } else {
            theme::set_theme("dark");
            self.theme.set("dark".to_owned());
        }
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
