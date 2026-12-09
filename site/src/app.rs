use crate::input::Input;
use crate::label::Label;
use crate::textarea::Textarea;
use crate::checkbox::Checkbox;
use crate::switch::Switch;
use crate::badge::Badge;
use crate::alert::Alert;
use crate::separator::Separator;
use crate::spinner::Spinner;
use crate::select::Select;
use crate::radio_group::RadioGroup;
use crate::radio::Radio;
use crate::tab_list::TabList;
use crate::tab::Tab;
use crate::tab_panel::TabPanel;
use crate::toast::Toast;
use crate::progress::Progress;
use crate::link::Link;
use crate::skeleton::Skeleton;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;
use web_sys::Element;

use crate::button::Button;
use crate::card::Card;
use crate::dialog::Dialog;
use crate::theme_toggle::ThemeToggle;

struct App {
    route: String,
    dialog_open: Signal<bool>,
    open_dialog: Rc<dyn Fn()>,
    close_dialog: Rc<dyn Fn()>,
    noop: Rc<dyn Fn()>,
    copied: Signal<bool>,
    copy_cmd: Rc<dyn Fn()>,
    markdown_copied: Signal<bool>,
    email: Signal<String>,
    bio: Signal<String>,
    tos: Signal<bool>,
    alerts: Signal<bool>,
    plan: Signal<String>,
    shipping: Signal<String>,
    tab: Signal<String>,
    toast_open: Signal<bool>,
    show_toast: Rc<dyn Fn()>,
    upload: Signal<f64>,
    advance_upload: Rc<dyn Fn()>,
}

impl App {
    fn new() -> Self {
        let route = current_path();
        set_document_title(title_for(&route));
        install_snippet_copy();
        let dialog_open = signal(false);
        let open_dialog = {
            let dialog_open = dialog_open.clone();
            Rc::new(move || dialog_open.set(true)) as Rc<dyn Fn()>
        };
        let close_dialog = {
            let dialog_open = dialog_open.clone();
            Rc::new(move || dialog_open.set(false)) as Rc<dyn Fn()>
        };
        let noop = Rc::new(|| {}) as Rc<dyn Fn()>;
        let copied = signal(false);
        let copy_cmd = {
            let copied = copied.clone();
            Rc::new(move || {
                let Some(window) = web_sys::window() else {
                    return;
                };
                let _ = window
                    .navigator()
                    .clipboard()
                    .write_text("npx tesso-ui init");
                copied.set(true);
                let copied = copied.clone();
                let callback = Closure::once_into_js(move || copied.set(false));
                let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
                    callback.unchecked_ref(),
                    1600,
                );
            }) as Rc<dyn Fn()>
        };
        let toast_open = signal(false);
        let show_toast = {
            let toast_open = toast_open.clone();
            Rc::new(move || toast_open.set(true)) as Rc<dyn Fn()>
        };
        let upload = signal(40.0);
        let advance_upload = {
            let upload = upload.clone();
            Rc::new(move || {
                let next = upload.get() + 20.0;
                upload.set(if next > 100.0 { 0.0 } else { next });
            }) as Rc<dyn Fn()>
        };
        Self {
            route,
            dialog_open,
            open_dialog,
            close_dialog,
            noop,
            copied,
            copy_cmd,
            markdown_copied: signal(false),
            email: signal(String::new()),
            bio: signal(String::new()),
            tos: signal(false),
            alerts: signal(true),
            plan: signal("pro".to_owned()),
            shipping: signal("standard".to_owned()),
            tab: signal("account".to_owned()),
            toast_open,
            show_toast,
            upload,
            advance_upload,
        }
    }

    fn hide_site_header(&self) -> bool {
        self.on_docs()
    }

    fn copy_init(&self) {
        (self.copy_cmd)();
    }

    fn hide_copy_icon(&self) -> bool {
        self.copied.get()
    }

    fn hide_check_icon(&self) -> bool {
        !self.copied.get()
    }

    fn copy_status(&self) -> &'static str {
        if self.copied.get() { "Copied" } else { "" }
    }

    fn on_docs(&self) -> bool {
        self.route.starts_with("/docs/")
    }

    fn hide_docs(&self) -> bool {
        !self.on_docs()
    }

    fn current_docs(&self) -> Option<&'static str> {
        if self.on_docs() { Some("page") } else { None }
    }

    fn nav_current(&self, path: &str) -> Option<&'static str> {
        if self.route == path { Some("page") } else { None }
    }

    fn nav_install(&self) -> Option<&'static str> {
        self.nav_current("/docs/install")
    }
    fn nav_init(&self) -> Option<&'static str> {
        self.nav_current("/docs/init")
    }
    fn nav_tokens(&self) -> Option<&'static str> {
        self.nav_current("/docs/tokens")
    }
    fn nav_wiring(&self) -> Option<&'static str> {
        self.nav_current("/docs/wiring")
    }
    fn nav_check(&self) -> Option<&'static str> {
        self.nav_current("/docs/check")
    }
    fn nav_add(&self) -> Option<&'static str> {
        self.nav_current("/docs/add")
    }
    fn nav_list(&self) -> Option<&'static str> {
        self.nav_current("/docs/list")
    }
    fn nav_button(&self) -> Option<&'static str> {
        self.nav_current("/docs/button")
    }
    fn nav_card(&self) -> Option<&'static str> {
        self.nav_current("/docs/card")
    }
    fn nav_dialog(&self) -> Option<&'static str> {
        self.nav_current("/docs/dialog")
    }
    fn nav_theme_toggle(&self) -> Option<&'static str> {
        self.nav_current("/docs/theme-toggle")
    }
    fn nav_input(&self) -> Option<&'static str> {
        self.nav_current("/docs/input")
    }
    fn nav_label(&self) -> Option<&'static str> {
        self.nav_current("/docs/label")
    }
    fn nav_textarea(&self) -> Option<&'static str> {
        self.nav_current("/docs/textarea")
    }
    fn nav_checkbox(&self) -> Option<&'static str> {
        self.nav_current("/docs/checkbox")
    }
    fn nav_switch(&self) -> Option<&'static str> {
        self.nav_current("/docs/switch")
    }
    fn nav_badge(&self) -> Option<&'static str> {
        self.nav_current("/docs/badge")
    }
    fn nav_alert(&self) -> Option<&'static str> {
        self.nav_current("/docs/alert")
    }
    fn nav_separator(&self) -> Option<&'static str> {
        self.nav_current("/docs/separator")
    }
    fn nav_spinner(&self) -> Option<&'static str> {
        self.nav_current("/docs/spinner")
    }
    fn nav_select(&self) -> Option<&'static str> {
        self.nav_current("/docs/select")
    }
    fn nav_radio_group(&self) -> Option<&'static str> {
        self.nav_current("/docs/radio-group")
    }
    fn nav_tabs(&self) -> Option<&'static str> {
        self.nav_current("/docs/tabs")
    }
    fn nav_toast(&self) -> Option<&'static str> {
        self.nav_current("/docs/toast")
    }
    fn nav_progress(&self) -> Option<&'static str> {
        self.nav_current("/docs/progress")
    }
    fn nav_link(&self) -> Option<&'static str> {
        self.nav_current("/docs/link")
    }
    fn nav_skeleton(&self) -> Option<&'static str> {
        self.nav_current("/docs/skeleton")
    }

    fn docs_md_href(&self) -> String {
        format!("{}.md", self.route)
    }

    fn docs_markdown(&self) -> &'static str {
        match self.route.as_str() {
            "/docs/install" => include_str!("../public/docs/install.md"),
            "/docs/init" => include_str!("../public/docs/init.md"),
            "/docs/tokens" => include_str!("../public/docs/tokens.md"),
            "/docs/wiring" => include_str!("../public/docs/wiring.md"),
            "/docs/check" => include_str!("../public/docs/check.md"),
            "/docs/add" => include_str!("../public/docs/add.md"),
            "/docs/list" => include_str!("../public/docs/list.md"),
            "/docs/button" => include_str!("../public/docs/button.md"),
            "/docs/card" => include_str!("../public/docs/card.md"),
            "/docs/dialog" => include_str!("../public/docs/dialog.md"),
            "/docs/theme-toggle" => include_str!("../public/docs/theme-toggle.md"),
            "/docs/input" => include_str!("../public/docs/input.md"),
            "/docs/label" => include_str!("../public/docs/label.md"),
            "/docs/textarea" => include_str!("../public/docs/textarea.md"),
            "/docs/checkbox" => include_str!("../public/docs/checkbox.md"),
            "/docs/switch" => include_str!("../public/docs/switch.md"),
            "/docs/badge" => include_str!("../public/docs/badge.md"),
            "/docs/alert" => include_str!("../public/docs/alert.md"),
            "/docs/separator" => include_str!("../public/docs/separator.md"),
            "/docs/spinner" => include_str!("../public/docs/spinner.md"),
            "/docs/select" => include_str!("../public/docs/select.md"),
            "/docs/radio-group" => include_str!("../public/docs/radio-group.md"),
            "/docs/tabs" => include_str!("../public/docs/tabs.md"),
            "/docs/toast" => include_str!("../public/docs/toast.md"),
            "/docs/progress" => include_str!("../public/docs/progress.md"),
            "/docs/link" => include_str!("../public/docs/link.md"),
            "/docs/skeleton" => include_str!("../public/docs/skeleton.md"),
            _ => "",
        }
    }

    fn copy_markdown(&self) {
        let Some(window) = web_sys::window() else {
            return;
        };
        let text = self.docs_markdown();
        if text.is_empty() {
            return;
        }
        let _ = window.navigator().clipboard().write_text(text);
        self.markdown_copied.set(true);
        let markdown_copied = self.markdown_copied.clone();
        let callback = Closure::once_into_js(move || markdown_copied.set(false));
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
            callback.unchecked_ref(),
            1600,
        );
    }

    fn markdown_status(&self) -> &'static str {
        if self.markdown_copied.get() { "Copied" } else { "" }
    }

    fn docs_heading(&self) -> &'static str {
        heading_for(&self.route)
    }

    fn copy_markdown_label(&self) -> &'static str {
        if self.markdown_copied.get() {
            "Copied"
        } else {
            "Copy Markdown"
        }
    }

    fn hide_copy_markdown_icon(&self) -> bool {
        self.markdown_copied.get()
    }

    fn hide_copied_markdown_icon(&self) -> bool {
        !self.markdown_copied.get()
    }

    fn hide_home(&self) -> bool {
        self.route != "/"
    }
    fn hide_install(&self) -> bool {
        self.route != "/docs/install"
    }
    fn hide_init(&self) -> bool {
        self.route != "/docs/init"
    }
    fn hide_tokens(&self) -> bool {
        self.route != "/docs/tokens"
    }
    fn hide_wiring(&self) -> bool {
        self.route != "/docs/wiring"
    }
    fn hide_check(&self) -> bool {
        self.route != "/docs/check"
    }
    fn hide_add(&self) -> bool {
        self.route != "/docs/add"
    }
    fn hide_list(&self) -> bool {
        self.route != "/docs/list"
    }
    fn hide_button(&self) -> bool {
        self.route != "/docs/button"
    }
    fn hide_card(&self) -> bool {
        self.route != "/docs/card"
    }
    fn hide_dialog(&self) -> bool {
        self.route != "/docs/dialog"
    }
    fn hide_theme_toggle(&self) -> bool {
        self.route != "/docs/theme-toggle"
    }
    fn hide_input(&self) -> bool {
        self.route != "/docs/input"
    }
    fn hide_label(&self) -> bool {
        self.route != "/docs/label"
    }
    fn hide_textarea(&self) -> bool {
        self.route != "/docs/textarea"
    }
    fn hide_checkbox(&self) -> bool {
        self.route != "/docs/checkbox"
    }
    fn hide_switch(&self) -> bool {
        self.route != "/docs/switch"
    }
    fn hide_badge(&self) -> bool {
        self.route != "/docs/badge"
    }
    fn hide_alert(&self) -> bool {
        self.route != "/docs/alert"
    }
    fn hide_separator(&self) -> bool {
        self.route != "/docs/separator"
    }
    fn hide_spinner(&self) -> bool {
        self.route != "/docs/spinner"
    }
    fn hide_select(&self) -> bool {
        self.route != "/docs/select"
    }
    fn hide_radio_group(&self) -> bool {
        self.route != "/docs/radio-group"
    }
    fn hide_tabs(&self) -> bool {
        self.route != "/docs/tabs"
    }
    fn hide_toast(&self) -> bool {
        self.route != "/docs/toast"
    }
    fn hide_progress(&self) -> bool {
        self.route != "/docs/progress"
    }
    fn hide_link(&self) -> bool {
        self.route != "/docs/link"
    }
    fn hide_skeleton(&self) -> bool {
        self.route != "/docs/skeleton"
    }
    fn hide_test(&self) -> bool {
        // Scaffolding route gated out of public surfaces (prep-for-prod H10).
        true
    }

    fn button_snippet(&self) -> &'static str {
        "<Button variant=\"primary\" size=\"md\" on_press=\"{{ state.save.clone() }}\">Save</Button>"
    }
    fn card_snippet(&self) -> &'static str {
        "<Card title=\"Shift\" description=\"A short line under the title.\">\n  <template slot=\"footer\">Footer</template>\n</Card>"
    }
    fn dialog_snippet(&self) -> &'static str {
        "<Dialog\n  open=\"{{ state.dialog_open.clone() }}\"\n  title=\"Reset the counter?\"\n  description=\"This sets the count back to zero.\"\n>\n  <template slot=\"footer\">Actions</template>\n</Dialog>"
    }
    fn theme_toggle_snippet(&self) -> &'static str {
        "<ThemeToggle></ThemeToggle>"
    }
    fn input_snippet(&self) -> &'static str {
        "<Label for_id=\"email\">Email</Label>\n<Input id=\"email\" type_name=\"email\" value=\"{{ state.email.clone() }}\"></Input>"
    }
    fn label_snippet(&self) -> &'static str {
        "<Label for_id=\"email\" required=\"{{ true }}\">Email</Label>"
    }
    fn textarea_snippet(&self) -> &'static str {
        "<Label for_id=\"bio\">Bio</Label>\n<Textarea id=\"bio\" value=\"{{ state.bio.clone() }}\"></Textarea>"
    }
    fn checkbox_snippet(&self) -> &'static str {
        "<Checkbox checked=\"{{ state.tos.clone() }}\">Accept the terms</Checkbox>"
    }
    fn switch_snippet(&self) -> &'static str {
        "<Switch checked=\"{{ state.alerts.clone() }}\">Email alerts</Switch>"
    }
    fn badge_snippet(&self) -> &'static str {
        "<Badge variant=\"default\">New</Badge>"
    }
    fn alert_snippet(&self) -> &'static str {
        "<Alert variant=\"warning\" title=\"Heads up\">\n  <p>Check failed on a foreground/background pair.</p>\n</Alert>"
    }
    fn separator_snippet(&self) -> &'static str {
        "<Separator></Separator>"
    }
    fn spinner_snippet(&self) -> &'static str {
        "<Spinner size=\"md\" label=\"Loading\"></Spinner>"
    }
    fn select_snippet(&self) -> &'static str {
        "<Label for_id=\"plan\">Plan</Label>\n<Select id=\"plan\" value=\"{{ state.plan.clone() }}\">\n  <option value=\"free\">Free</option>\n  <option value=\"pro\">Pro</option>\n  <option value=\"team\">Team</option>\n</Select>"
    }
    fn radio_group_snippet(&self) -> &'static str {
        "<RadioGroup legend=\"Shipping\">\n  <Radio name=\"shipping\" value=\"standard\" selected=\"{{ state.shipping.clone() }}\">Standard</Radio>\n  <Radio name=\"shipping\" value=\"express\" selected=\"{{ state.shipping.clone() }}\">Express</Radio>\n</RadioGroup>"
    }
    fn tabs_snippet(&self) -> &'static str {
        "<TabList label=\"Account settings\">\n  <Tab group=\"settings\" value=\"account\" selected=\"{{ state.tab.clone() }}\">Account</Tab>\n  <Tab group=\"settings\" value=\"password\" selected=\"{{ state.tab.clone() }}\">Password</Tab>\n</TabList>\n<TabPanel group=\"settings\" value=\"account\" selected=\"{{ state.tab.clone() }}\">\n  <p>Name and email.</p>\n</TabPanel>\n<TabPanel group=\"settings\" value=\"password\" selected=\"{{ state.tab.clone() }}\">\n  <p>Change your password.</p>\n</TabPanel>"
    }
    fn toast_snippet(&self) -> &'static str {
        "<Toast open=\"{{ state.saved.clone() }}\" title=\"Saved\" variant=\"success\">\n  <p>Your settings were updated.</p>\n</Toast>"
    }
    fn progress_snippet(&self) -> &'static str {
        "<Progress value=\"{{ state.upload.clone() }}\" label=\"Upload\"></Progress>"
    }
    fn link_snippet(&self) -> &'static str {
        "<Link href=\"/docs/button\">Button docs</Link>\n<Link href=\"https://github.com/fusor-rs/fusor\" external=\"{{ true }}\">Fusor</Link>"
    }
    fn skeleton_snippet(&self) -> &'static str {
        "<Skeleton shape=\"circle\"></Skeleton>\n<Skeleton width=\"12rem\"></Skeleton>\n<Skeleton shape=\"rect\"></Skeleton>"
    }
    fn add_snippet(&self) -> &'static str {
        "npx tesso-ui add button card dialog\nnpx tesso-ui add input label checkbox\nnpx tesso-ui add select tabs toast\nnpx tesso-ui add button --diff\nnpx tesso-ui add button --force\nnpx tesso-ui add button --registry ../registry"
    }
    fn list_snippet(&self) -> &'static str {
        "npx tesso-ui list\nnpx tesso-ui list --registry ../registry"
    }
    fn wiring_links_snippet(&self) -> &'static str {
        "<link rel=\"stylesheet\" href=\"/tokens.css\" />\n<link rel=\"stylesheet\" href=\"/tesso.css\" />\n<link rel=\"stylesheet\" href=\"/app.css\" />"
    }
    fn wiring_fouc_snippet(&self) -> &'static str {
        "<script>\n  (function () {\n    try {\n      var stored = localStorage.getItem(\"theme\");\n      var dark =\n        stored === \"dark\" ||\n        (stored !== \"light\" &&\n          window.matchMedia(\"(prefers-color-scheme: dark)\").matches);\n      if (dark) document.documentElement.classList.add(\"dark\");\n    } catch (e) {}\n  })();\n</script>"
    }
    fn wiring_cargo_snippet(&self) -> &'static str {
        "[package.metadata.fusor]\nassets = { \"/\" = \"public\" }\ntailwind = \"web/app.css\"\noutput = \"dist\"\nbase-path = \"/\""
    }
}

fn install_snippet_copy() {
    let Some(document) = web_sys::window().and_then(|window| window.document()) else {
        return;
    };
    let closure = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
        let Some(target) = event.target().and_then(|t| t.dyn_into::<Element>().ok()) else {
            return;
        };
        let Ok(Some(btn)) = target.closest("[data-snippet-copy]") else {
            return;
        };
        let Ok(Some(wrap)) = btn.closest(".code-wrap") else {
            return;
        };
        let Ok(Some(pre)) = wrap.query_selector("pre") else {
            return;
        };
        let text = pre.text_content().unwrap_or_default();
        let Some(window) = web_sys::window() else {
            return;
        };
        let _ = window.navigator().clipboard().write_text(&text);
        if let Ok(Some(idle)) = btn.query_selector("[data-copy-idle]") {
            let _ = idle.set_attribute("hidden", "");
        }
        if let Ok(Some(done)) = btn.query_selector("[data-copy-done]") {
            let _ = done.remove_attribute("hidden");
        }
        if let Some(doc) = web_sys::window().and_then(|w| w.document()) {
            if let Ok(Some(live)) = doc.query_selector("#snippet-copy-status") {
                live.set_text_content(Some("Copied"));
            }
        }
        let btn = btn.clone();
        let callback = Closure::once_into_js(move || {
            if let Ok(Some(idle)) = btn.query_selector("[data-copy-idle]") {
                let _ = idle.remove_attribute("hidden");
            }
            if let Ok(Some(done)) = btn.query_selector("[data-copy-done]") {
                let _ = done.set_attribute("hidden", "");
            }
            if let Some(doc) = web_sys::window().and_then(|w| w.document()) {
                if let Ok(Some(live)) = doc.query_selector("#snippet-copy-status") {
                    live.set_text_content(Some(""));
                }
            }
        });
        let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
            callback.unchecked_ref(),
            1600,
        );
    });
    let _ = document
        .add_event_listener_with_callback("click", closure.as_ref().unchecked_ref());
    closure.forget();
}

fn current_path() -> String {
    let raw = web_sys::window()
        .and_then(|window| window.location().pathname().ok())
        .unwrap_or_else(|| "/".to_owned());
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "/index.html" {
        return "/".to_owned();
    }
    let without_slash = trimmed.trim_end_matches('/');
    if without_slash.is_empty() {
        "/".to_owned()
    } else {
        without_slash.to_owned()
    }
}

fn heading_for(route: &str) -> &'static str {
    match route {
        "/docs/install" => "Install",
        "/docs/init" => "Init",
        "/docs/tokens" => "Tokens",
        "/docs/wiring" => "Wiring",
        "/docs/check" => "Check",
        "/docs/add" => "Add",
        "/docs/list" => "List",
        "/docs/button" => "Button",
        "/docs/card" => "Card",
        "/docs/dialog" => "Dialog",
        "/docs/theme-toggle" => "Theme Toggle",
        "/docs/input" => "Input",
        "/docs/label" => "Label",
        "/docs/textarea" => "Textarea",
        "/docs/checkbox" => "Checkbox",
        "/docs/switch" => "Switch",
        "/docs/badge" => "Badge",
        "/docs/alert" => "Alert",
        "/docs/separator" => "Separator",
        "/docs/spinner" => "Spinner",
        "/docs/select" => "Select",
        "/docs/radio-group" => "Radio Group",
        "/docs/tabs" => "Tabs",
        "/docs/toast" => "Toast",
        "/docs/progress" => "Progress",
        "/docs/link" => "Link",
        "/docs/skeleton" => "Skeleton",
        "/test" => "Test",
        _ => "Page not found",
    }
}

fn title_for(route: &str) -> &'static str {
    match route {
        "/" => "Tesso",
        "/docs/install" => "Install — Tesso",
        "/docs/init" => "Init — Tesso",
        "/docs/tokens" => "Tokens — Tesso",
        "/docs/wiring" => "Wiring — Tesso",
        "/docs/check" => "Check — Tesso",
        "/docs/add" => "Add — Tesso",
        "/docs/list" => "List — Tesso",
        "/docs/button" => "Button — Tesso",
        "/docs/card" => "Card — Tesso",
        "/docs/dialog" => "Dialog — Tesso",
        "/docs/theme-toggle" => "Theme Toggle — Tesso",
        "/docs/input" => "Input — Tesso",
        "/docs/label" => "Label — Tesso",
        "/docs/textarea" => "Textarea — Tesso",
        "/docs/checkbox" => "Checkbox — Tesso",
        "/docs/switch" => "Switch — Tesso",
        "/docs/badge" => "Badge — Tesso",
        "/docs/alert" => "Alert — Tesso",
        "/docs/separator" => "Separator — Tesso",
        "/docs/spinner" => "Spinner — Tesso",
        "/docs/select" => "Select — Tesso",
        "/docs/radio-group" => "Radio Group — Tesso",
        "/docs/tabs" => "Tabs — Tesso",
        "/docs/toast" => "Toast — Tesso",
        "/docs/progress" => "Progress — Tesso",
        "/docs/link" => "Link — Tesso",
        "/docs/skeleton" => "Skeleton — Tesso",
        "/test" => "Test — Tesso",
        _ => "Not found — Tesso",
    }
}

fn set_document_title(title: &str) {
    if let Some(document) = web_sys::window().and_then(|window| window.document()) {
        document.set_title(title);
    }
}

fusor::template!("web/index.html");
