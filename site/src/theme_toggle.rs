use crate::theme;
use fusor::prelude::*;

#[derive(FromInputs)]
pub struct ThemeToggle {
    #[input]
    theme: Signal<String>,
}

impl ThemeToggle {
    fn toggle(&self) {
        let next = if self.theme.get() == "dark" {
            "light"
        } else {
            "dark"
        };
        theme::set_theme(next);
        self.theme.set(next.to_owned());
    }

    fn label(&self) -> &'static str {
        if self.theme.get() == "dark" {
            "Switch to light theme"
        } else {
            "Switch to dark theme"
        }
    }

    fn hide_moon(&self) -> bool {
        self.theme.get() == "dark"
    }

    fn hide_sun(&self) -> bool {
        self.theme.get() != "dark"
    }
}

fusor::template!("web/components/theme_toggle.html");
