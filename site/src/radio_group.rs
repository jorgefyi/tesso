//! RadioGroup copied by `tesso add radio-group`.
//!
//! Native `<fieldset>` whose `<legend>` names a set of Radio children.
//! `orientation` is `vertical` (default) or `horizontal`. `disabled` disables
//! every radio inside through the fieldset.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct RadioGroup {
    #[input]
    legend: &'static str,
    #[input(default = "vertical")]
    orientation: &'static str,
    #[input(default = false.into())]
    disabled: Live<bool>,
}

fusor::template!("web/components/radio_group.html");
