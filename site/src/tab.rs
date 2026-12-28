//! Tab copied by `tesso add tabs`.
//!
//! One `role="tab"` button. Every Tab and TabPanel in a set shares the same
//! `group` (an id prefix) and the same `Signal<String>` as `selected`. The tab
//! whose `value` equals the signal is selected and is the only one in the tab
//! order; pressing a tab writes its `value`. Start the signal on one of the
//! values so keyboard users can reach the list. `class` adds your own classes
//! to the tab.

use fusor::prelude::*;

#[derive(FromInputs)]
pub struct Tab {
    #[input]
    group: &'static str,
    #[input]
    value: &'static str,
    #[input]
    selected: Signal<String>,
    #[input(default = false)]
    disabled: bool,
    #[input(default = "")]
    class: &'static str,
}

impl Tab {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-tab");
        if self.is_selected() {
            out.push_str(" tesso-tab-selected");
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn is_selected(&self) -> bool {
        self.selected.get() == self.value
    }

    fn aria_selected(&self) -> &'static str {
        if self.is_selected() { "true" } else { "false" }
    }

    fn tab_index(&self) -> &'static str {
        if self.is_selected() { "0" } else { "-1" }
    }

    fn tab_id(&self) -> String {
        format!("{}-tab-{}", self.group, self.value)
    }

    fn panel_id(&self) -> String {
        format!("{}-panel-{}", self.group, self.value)
    }

    fn select(&self) {
        if self.disabled {
            return;
        }
        self.selected.set(self.value.to_owned());
    }
}

fusor::template!("web/components/tab.html");
