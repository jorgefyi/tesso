//! Settings copied by `tesso add settings`.
//!
//! A whole page: a profile, a few preferences, and a way to delete the
//! account. People edit a draft. A bar with Save and Discard shows while the
//! draft is not what is `saved`.
//!
//! Your app owns `saved`. `on_save` gets the new settings. Send them, set
//! `pending` while you wait, and then set `saved` to them, or say what went
//! wrong in `error`.
//!
//! To add a setting, put it in `Profile`, in `Draft`, and in
//! `web/components/screens/settings.html`.

use std::cell::RefCell;
use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::alert::Alert;
use crate::button::Button;
use crate::dialog::Dialog;
use crate::field::Field;
use crate::input::Input;
use crate::live::Live;
use crate::radio::Radio;
use crate::radio_group::RadioGroup;
use crate::select::Select;
use crate::switch::Switch;
use crate::textarea::Textarea;

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Profile {
    pub name: String,
    pub email: String,
    pub about: String,
    pub language: String,
    pub time_zone: String,
    /// `monday` or `sunday`.
    pub week_start: String,
    pub mentions: bool,
    pub comments: bool,
    pub summary: bool,
}

/// A signal for each control.
#[derive(Clone)]
struct Draft {
    name: Signal<String>,
    email: Signal<String>,
    about: Signal<String>,
    language: Signal<String>,
    time_zone: Signal<String>,
    week_start: Signal<String>,
    mentions: Signal<bool>,
    comments: Signal<bool>,
    summary: Signal<bool>,
}

impl Draft {
    fn new(from: Profile) -> Self {
        Self {
            name: signal(from.name),
            email: signal(from.email),
            about: signal(from.about),
            language: signal(from.language),
            time_zone: signal(from.time_zone),
            week_start: signal(from.week_start),
            mentions: signal(from.mentions),
            comments: signal(from.comments),
            summary: signal(from.summary),
        }
    }

    fn get(&self) -> Profile {
        Profile {
            name: self.name.get(),
            email: self.email.get(),
            about: self.about.get(),
            language: self.language.get(),
            time_zone: self.time_zone.get(),
            week_start: self.week_start.get(),
            mentions: self.mentions.get(),
            comments: self.comments.get(),
            summary: self.summary.get(),
        }
    }

    fn set(&self, to: Profile) {
        batch(|| {
            self.name.set(to.name);
            self.email.set(to.email);
            self.about.set(to.about);
            self.language.set(to.language);
            self.time_zone.set(to.time_zone);
            self.week_start.set(to.week_start);
            self.mentions.set(to.mentions);
            self.comments.set(to.comments);
            self.summary.set(to.summary);
        });
    }
}

#[derive(fusor::Inputs)]
pub struct SettingsInputs {
    pub saved: Live<Profile>,
    pub on_save: Rc<dyn Fn(Profile)>,
    #[input(default = false.into())]
    pub pending: Live<bool>,
    #[input(default = String::new().into())]
    pub error: Live<String>,
    pub on_delete: Rc<dyn Fn()>,
    /// Extra classes for the root element.
    #[input(default = "")]
    pub class: &'static str,
}

pub struct Settings {
    saved: Live<Profile>,
    on_save: Rc<dyn Fn(Profile)>,
    pending: Live<bool>,
    error: Live<String>,
    on_delete: Rc<dyn Fn()>,
    class: &'static str,
    draft: Draft,
    changed: Memo<bool>,
    /// Nothing is marked wrong before the first try.
    attempted: Signal<bool>,
    confirm_open: Signal<bool>,
    _effects: [Effect; 2],
}

impl fusor::FromInputs for Settings {
    type Inputs = SettingsInputs;
    type Error = std::convert::Infallible;

    fn from_inputs(inputs: SettingsInputs, _owner: OwnerHandle) -> Result<Self, Self::Error> {
        let first = untrack(|| inputs.saved.get());
        let draft = Draft::new(first.clone());
        let changed = memo({
            let (draft, saved) = (draft.clone(), inputs.saved.clone());
            move || draft.get() != saved.get()
        });
        // New saved settings replace the draft, but not what someone typed in the meantime.
        let follow = effect({
            let (draft, saved) = (draft.clone(), inputs.saved.clone());
            let last = RefCell::new(first);
            move || {
                let new = saved.get();
                let old = last.replace(new.clone());
                if untrack(|| draft.get()) == old {
                    draft.set(new);
                }
            }
        });
        let leave_bar = effect({
            let changed = changed.clone();
            move || {
                if !changed.get() {
                    leave_save_bar();
                }
            }
        });
        Ok(Self {
            saved: inputs.saved,
            on_save: inputs.on_save,
            pending: inputs.pending,
            error: inputs.error,
            on_delete: inputs.on_delete,
            class: inputs.class,
            draft,
            changed,
            attempted: signal(false),
            confirm_open: signal(false),
            _effects: [follow, leave_bar],
        })
    }
}

impl Settings {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-settings");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn name_error(&self) -> Derived<String> {
        let (name, attempted) = (self.draft.name.clone(), self.attempted.clone());
        derived(move || if attempted.get() { name_problem(&name.get()) } else { "" }.to_owned())
    }

    fn email_error(&self) -> Derived<String> {
        let (email, attempted) = (self.draft.email.clone(), self.attempted.clone());
        derived(move || if attempted.get() { email_problem(&email.get()) } else { "" }.to_owned())
    }

    fn status(&self) -> &'static str {
        if self.changed.get() { "You have unsaved changes" } else { "" }
    }

    fn submit(&self, event: &web_sys::Event) {
        event.prevent_default();
        self.attempted.set(true);
        let draft = self.draft.get();
        if !name_problem(&draft.name).is_empty() || !email_problem(&draft.email).is_empty() {
            focus_first_problem(event);
        } else if self.changed.get() {
            (self.on_save)(draft);
        }
    }

    fn discard(&self) {
        self.attempted.set(false);
        self.draft.set(self.saved.get());
    }

    fn ask_delete(&self) {
        self.confirm_open.set(true);
    }

    fn keep(&self) {
        self.confirm_open.set(false);
    }

    fn delete(&self) {
        self.confirm_open.set(false);
        (self.on_delete)();
    }
}

fn name_problem(name: &str) -> &'static str {
    if name.trim().is_empty() { "Enter your name" } else { "" }
}

fn email_problem(email: &str) -> &'static str {
    match email.trim().split_once('@') {
        _ if email.trim().is_empty() => "Enter your email address",
        Some((name, domain)) if !name.is_empty() && !domain.is_empty() => "",
        _ => "Enter a whole address, such as you@example.com",
    }
}

fn element(id: &str) -> Option<web_sys::HtmlElement> {
    web_sys::window()?.document()?.get_element_by_id(id)?.dyn_into().ok()
}

/// The bar goes away with the button that has the focus, so the title takes it, without scrolling there.
fn leave_save_bar() {
    let in_bar = element("tesso-settings-save").is_some_and(|bar| bar.matches(":focus-within").unwrap_or(false));
    if let (true, Some(title)) = (in_bar, element("tesso-settings-title")) {
        let options = web_sys::FocusOptions::new();
        options.set_prevent_scroll(true);
        let _ = title.focus_with_options(&options);
    }
}

/// The fields are marked wrong by the next turn.
fn focus_first_problem(event: &web_sys::Event) {
    let form = event.target().and_then(|target| target.dyn_into::<web_sys::Element>().ok());
    let (Some(form), Some(window)) = (form, web_sys::window()) else {
        return;
    };
    let focus = Closure::once_into_js(move || {
        let problem = form.query_selector("[aria-invalid=\"true\"]").ok().flatten();
        if let Some(control) = problem.and_then(|element| element.dyn_into::<web_sys::HtmlElement>().ok()) {
            let _ = control.focus();
        }
    });
    let _ = window.set_timeout_with_callback(focus.unchecked_ref());
}

fusor::template!("web/components/screens/settings.html");

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_draft_gives_back_what_it_was_given() {
        let profile = Profile { name: "Ada".into(), week_start: "sunday".into(), comments: true, ..Profile::default() };
        let draft = Draft::new(Profile::default());
        draft.set(profile.clone());
        assert_eq!(draft.get(), profile);
        assert_eq!(Draft::new(profile.clone()).get(), profile);
    }

    #[test]
    fn a_name_and_an_email_are_needed() {
        assert_ne!(name_problem("  "), "");
        assert_eq!(name_problem("Ada"), "");
        for email in ["", "ada", "@example.com", "ada@"] {
            assert_ne!(email_problem(email), "", "{email}");
        }
        assert_eq!(email_problem(" ada@example.com "), "");
    }
}
