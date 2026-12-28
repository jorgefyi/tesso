use crate::{
    app::Store, button::Button, card::Card, field::Field, input::Input, session::Session,
    textarea::Textarea,
};
use fusor::prelude::*;
use fusor_std::forms::TextField;
use std::rc::Rc;
use wasm_bindgen::JsValue;

pub struct Away;
pub struct EditorPage {
    store: Rc<Store>,
}
impl EditorPage {
    pub fn new(owner: OwnerHandle) -> Result<Self, JsValue> {
        Ok(Self {
            store: Store::context(&owner)?,
        })
    }
    fn close(&self) -> Rc<dyn Fn()> {
        let store = self.store.clone();
        Rc::new(move || store.close())
    }
    fn open(&self) -> Rc<dyn Fn()> {
        let store = self.store.clone();
        Rc::new(move || store.open())
    }
}
pub struct Editor {
    store: Rc<Store>,
    session: Rc<Session>,
    name: &'static str,
}
/// The field's error, once it should be visible.
fn message<T: 'static>(field: &TextField<T>) -> Derived<String> {
    let field = field.clone();
    derived(move || field.message())
}
impl Editor {
    fn saving(&self) -> Derived<bool> {
        let session = self.session.clone();
        derived(move || session.save.pending())
    }
    fn cannot_save(&self) -> Derived<bool> {
        let session = self.session.clone();
        derived(move || session.save.pending() || session.form.status().unresolved())
    }
    fn reload(&self) -> Rc<dyn Fn()> {
        let (store, session) = (self.store.clone(), self.session.clone());
        Rc::new(move || {
            if let Some(data) = store.remote.get().data() {
                session.reload_reviewed(&data.value);
            }
        })
    }
}
fusor::bindings!(views);

#[derive(fusor::Inputs)]
pub struct EditorInputs {
    pub store: Rc<Store>,
    pub name: &'static str,
}
impl fusor::dom::FromInputs for Editor {
    type Inputs = EditorInputs;
    type Error = fusor::dom::JsValue;
    fn from_inputs(
        inputs: Self::Inputs,
        _owner: fusor::OwnerHandle,
    ) -> Result<Self, fusor::dom::JsValue> {
        let session = inputs
            .store
            .session
            .get()
            .ok_or_else(|| JsValue::from_str("Editing session is closed"))?;
        Ok(Self {
            store: inputs.store,
            session,
            name: inputs.name,
        })
    }
}

#[derive(fusor::Inputs)]
pub struct EmptyInputs {}
impl fusor::dom::FromInputs for EditorPage {
    type Inputs = EmptyInputs;
    type Error = fusor::dom::JsValue;
    fn from_inputs(
        _: Self::Inputs,
        owner: fusor::OwnerHandle,
    ) -> Result<Self, wasm_bindgen::JsValue> {
        Self::new(owner)
    }
}
impl fusor::dom::FromInputs for Away {
    type Inputs = EmptyInputs;
    type Error = fusor::dom::JsValue;
    fn from_inputs(_: Self::Inputs, _: fusor::OwnerHandle) -> Result<Self, wasm_bindgen::JsValue> {
        Ok(Self)
    }
}
