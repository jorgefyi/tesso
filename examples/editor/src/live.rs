//! Live inputs copied by `tesso add` with the components that use them.
//!
//! Fusor reads a component's inputs once, when it creates the component, so a
//! plain `bool` never changes afterwards. A `Live<bool>` is read again whenever
//! the signals behind it change. Pass a fixed value or something reactive, and
//! end it with `.into()`:
//!
//! - `disabled="{{ true.into() }}"`
//! - `disabled="{{ state.saving.clone().into() }}"` for a `Signal` or `Memo`
//! - `disabled="{{ state.locked().into() }}"` for a method returning `Derived<bool>`

use fusor::prelude::*;

#[derive(Clone)]
pub struct Live<T>(Derived<T>);

impl<T> Live<T> {
    /// The current value. Reading it in a template keeps the template up to date.
    pub fn get(&self) -> T {
        self.0.get()
    }
}

impl<T: Clone + 'static> From<T> for Live<T> {
    fn from(value: T) -> Self {
        Self(derived(move || value.clone()))
    }
}

impl From<&'static str> for Live<String> {
    fn from(value: &'static str) -> Self {
        Self(derived(move || value.to_owned()))
    }
}

impl<T: Clone + 'static> From<Signal<T>> for Live<T> {
    fn from(value: Signal<T>) -> Self {
        Self(derived(move || value.get()))
    }
}

impl<T: Clone + 'static> From<Memo<T>> for Live<T> {
    fn from(value: Memo<T>) -> Self {
        Self(derived(move || value.get()))
    }
}

impl<T> From<Derived<T>> for Live<T> {
    fn from(value: Derived<T>) -> Self {
        Self(value)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_string_literal_is_a_live_string() {
        assert_eq!(Live::<String>::from("hello").get(), "hello");
    }

    #[test]
    fn plain_values_still_convert() {
        let s: Live<String> = String::new().into();
        assert_eq!(s.get(), "");
        assert!(Live::<bool>::from(true).get());
    }
}
