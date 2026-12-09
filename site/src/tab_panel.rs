//! TabPanel copied by `tesso add tabs`.
//!
//! `role="tabpanel"` region shown while `selected` equals its `value`. Use the
//! same `group` and `value` as its Tab so `aria-controls` and
//! `aria-labelledby` point at each other.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct TabPanel {
    #[input]
    group: &'static str,
    #[input]
    value: &'static str,
    #[input]
    selected: Signal<String>,
}

impl TabPanel {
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
