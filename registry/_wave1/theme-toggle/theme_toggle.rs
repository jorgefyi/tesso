//! ThemeToggle copied by `tesso add theme-toggle`.
//!
//! Segmented Light/Dark control. Toggles `.dark` on `<html>` and persists the
//! choice in `localStorage`. Depends on Button styles (`tesso add` pulls
//! `button` first). Put the FOUC theme script in `web/index.html` so the first
//! paint matches the stored or OS preference.

use crate::theme;
use fusor::prelude::*;

#[derive(FromInputs)]
pub struct ThemeToggle {
    #[local(init = signal(theme::current_theme().to_owned()))]
    theme: Signal<String>,
}

impl ThemeToggle {
    fn set_light(&self) {
        theme::set_theme("light");
        self.theme.set("light".to_owned());
    }

    fn set_dark(&self) {
        theme::set_theme("dark");
        self.theme.set("dark".to_owned());
    }

    fn light_pressed(&self) -> bool {
        self.theme.get() == "light"
    }

    fn dark_pressed(&self) -> bool {
        self.theme.get() == "dark"
    }
}

fusor::template!("web/components/theme_toggle.html");
