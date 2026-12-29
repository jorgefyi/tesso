//! TabPanel copied by `tesso add tabs`.
//!
//! `role="tabpanel"` region shown while `selected` equals its `value`. Use the
//! same `group` and `value` as its Tab so `aria-controls` and
//! `aria-labelledby` point at each other. `class` adds your own classes to the panel.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct TabPanel {
    #[input]
    group: &'static str,
    #[input]
    value: &'static str,
    #[input]
    selected: Signal<String>,
    #[input(default = "")]
    class: &'static str,
}

impl TabPanel {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-tab-panel");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn hidden(&self) -> bool {
        self.selected.get() != self.value
    }

    fn tab_id(&self) -> String {
        format!("{}-tab-{}", self.group, self.value)
    }

    fn panel_id(&self) -> String {
        format!("{}-panel-{}", self.group, self.value)
    }
}

fusor::template!("web/components/tab_panel.html");
