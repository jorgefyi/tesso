//! What the form controls and Field share, copied by `tesso add`.

// Each control uses only part of this file.
#![allow(dead_code)]

use fusor::bind::TextValue;
use fusor::prelude::*;
use std::rc::Rc;

use crate::live::Live;

/// The value a text control edits. Convert it from anything Fusor's `bind`
/// accepts, such as a `Signal<String>`, a `Signal<u32>`, or a `TextField<T>`
/// from `fusor_std::forms`:
///
/// `value="{{ state.email.clone().into() }}"`
pub struct Text(pub BoundText);

impl<V: TextValue> From<V> for Text {
    fn from(value: V) -> Self {
        Self(BoundText(Rc::new(value)))
    }
}

/// A `TextValue` of any type, for the control's own template to `bind`.
#[derive(Clone)]
pub struct BoundText(Rc<dyn AnyText>);

/// `TextValue` requires `Clone`, so it cannot be a trait object itself.
trait AnyText {
    fn text(&self) -> String;
    fn shows(&self, text: &str) -> bool;
    fn edit(&self, text: String);
    fn touch(&self);
}

impl<V: TextValue> AnyText for V {
    fn text(&self) -> String {
        TextValue::text(self)
    }
    fn shows(&self, text: &str) -> bool {
        TextValue::shows(self, text)
    }
    fn edit(&self, text: String) {
        TextValue::edit(self, text);
    }
    fn touch(&self) {
        TextValue::touch(self);
    }
}

impl TextValue for BoundText {
    fn text(&self) -> String {
        self.0.text()
    }
    fn shows(&self, text: &str) -> bool {
        self.0.shows(text)
    }
    fn edit(&self, text: String) {
        self.0.edit(text);
    }
    fn touch(&self) {
        self.0.touch();
    }
}

/// What a Field tells the control inside it.
#[derive(Clone)]
pub struct FieldInfo {
    pub id: String,
    /// The ids that describe the control, for `aria-describedby`: the help text,
    /// if there is any, then the error.
    pub error_id: String,
    pub error: Live<String>,
    pub required: bool,
}

impl ContextKey for FieldInfo {
    type Value = FieldInfo;
}

/// The id, name, and error state of one control. The Field around it, if there
/// is one, wins over the control's own `id`, so the label always matches.
pub struct ControlAttrs {
    id: &'static str,
    name: &'static str,
    invalid: Live<bool>,
    field: Option<Rc<FieldInfo>>,
}

impl ControlAttrs {
    pub fn new(
        owner: &OwnerHandle,
        id: &'static str,
        name: &'static str,
        invalid: Live<bool>,
    ) -> Self {
        Self {
            id,
            name,
            invalid,
            field: owner.context::<FieldInfo>(),
        }
    }

    pub fn id(&self) -> Option<&str> {
        match &self.field {
            Some(field) => Some(&field.id),
            None => filled(self.id),
        }
    }

    pub fn name(&self) -> Option<&str> {
        filled(self.name)
    }

    pub fn invalid(&self) -> bool {
        self.invalid.get()
            || self
                .field
                .as_ref()
                .is_some_and(|field| !field.error.get().is_empty())
    }

    pub fn aria_invalid(&self) -> Option<&'static str> {
        self.invalid().then_some("true")
    }

    pub fn aria_required(&self) -> Option<&'static str> {
        self.field
            .as_ref()
            .is_some_and(|field| field.required)
            .then_some("true")
    }

    pub fn described_by(&self) -> Option<&str> {
        self.field.as_ref().map(|field| field.error_id.as_str())
    }
}

/// The text, or `None` so the attribute is left off.
pub fn filled(text: &'static str) -> Option<&'static str> {
    (!text.is_empty()).then_some(text)
}
