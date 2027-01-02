//! Sign In copied by `tesso add sign-in`.
//!
//! A whole page: a form with an email, a password, and a way to get help. It
//! checks that both are filled in, then hands them to `on_submit`. Your app
//! sends the request, sets `pending` while it waits, and puts what went wrong in
//! `error`. Change the words and the links in `web/components/screens/sign_in.html`.

use std::rc::Rc;

use fusor::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen::closure::Closure;

use crate::alert::Alert;
use crate::button::Button;
use crate::checkbox::Checkbox;
use crate::field::Field;
use crate::input::Input;
use crate::link::Link;
use crate::live::Live;

/// What the person typed.
#[derive(Clone, PartialEq, Eq)]
pub struct Credentials {
    pub email: String,
    pub password: String,
    pub remember: bool,
}

#[derive(FromInputs)]
pub struct SignIn {
    #[input(default = no_submit())]
    on_submit: Rc<dyn Fn(Credentials)>,
    #[input(default = false.into())]
    pending: Live<bool>,
    #[input(default = String::new().into())]
    error: Live<String>,
    #[input(default = "/forgot-password")]
    forgot_href: &'static str,
    #[input(default = "/sign-up")]
    sign_up_href: &'static str,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
    #[local(init = signal(String::new()))]
    email: Signal<String>,
    #[local(init = signal(String::new()))]
    password: Signal<String>,
    #[local(init = signal(true))]
    remember: Signal<bool>,
    /// Nothing is marked wrong before the first try.
    #[local(init = signal(false))]
    attempted: Signal<bool>,
}

fn no_submit() -> Rc<dyn Fn(Credentials)> {
    Rc::new(|_| {})
}

impl SignIn {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-sign-in");
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn email_error(&self) -> Derived<String> {
        let (email, attempted) = (self.email.clone(), self.attempted.clone());
        derived(move || if attempted.get() { email_problem(&email.get()) } else { "" }.to_owned())
    }

    fn password_error(&self) -> Derived<String> {
        let (password, attempted) = (self.password.clone(), self.attempted.clone());
        derived(move || if attempted.get() { password_problem(&password.get()) } else { "" }.to_owned())
    }

    fn submit(&self, event: &web_sys::Event) {
        event.prevent_default();
        self.attempted.set(true);
        let credentials = Credentials {
            email: self.email.get_untracked().trim().to_owned(),
            password: self.password.get_untracked(),
            remember: self.remember.get_untracked(),
        };
        if email_problem(&credentials.email).is_empty() && password_problem(&credentials.password).is_empty() {
            (self.on_submit)(credentials);
        } else {
            focus_first_problem(event);
        }
    }
}

fn email_problem(email: &str) -> &'static str {
    match email.trim().split_once('@') {
        _ if email.trim().is_empty() => "Enter your email address",
        Some((name, domain)) if !name.is_empty() && !domain.is_empty() => "",
        _ => "Enter a whole address, such as you@example.com",
    }
}

fn password_problem(password: &str) -> &'static str {
    if password.is_empty() { "Enter your password" } else { "" }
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

fusor::template!("web/components/screens/sign_in.html");

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_email_needs_both_sides_of_the_at_sign() {
        assert_eq!(email_problem("  "), "Enter your email address");
        for email in ["ada", "@example.com", "ada@"] {
            assert_ne!(email_problem(email), "", "{email}");
        }
        assert_eq!(email_problem(" ada@example.com "), "");
    }

    #[test]
    fn any_password_will_do() {
        assert_eq!(password_problem(""), "Enter your password");
        assert_eq!(password_problem(" "), "");
    }
}
