use std::rc::Rc;

use fusor::prelude::*;

use crate::button::Button;
use crate::card::Card;
use crate::dialog::Dialog;
use crate::theme_toggle::ThemeToggle;

/// How many people fit.
const CAPACITY: i32 = 20;

struct App {
    count: Signal<i32>,
    reset_open: Signal<bool>,
    details_open: Signal<bool>,
    increment: Rc<dyn Fn()>,
    decrement: Rc<dyn Fn()>,
    ask_reset: Rc<dyn Fn()>,
    cancel_reset: Rc<dyn Fn()>,
    confirm_reset: Rc<dyn Fn()>,
    ask_details: Rc<dyn Fn()>,
    close_details: Rc<dyn Fn()>,
}

impl App {
    fn new() -> Self {
        let count = signal(0);
        let reset_open = signal(false);
        let details_open = signal(false);
        let increment = {
            let count = count.clone();
            Rc::new(move || count.update(|n| *n += 1)) as Rc<dyn Fn()>
        };
        let decrement = {
            let count = count.clone();
            Rc::new(move || count.update(|n| *n -= 1)) as Rc<dyn Fn()>
        };
        let ask_reset = {
            let reset_open = reset_open.clone();
            Rc::new(move || reset_open.set(true)) as Rc<dyn Fn()>
        };
        let cancel_reset = {
            let reset_open = reset_open.clone();
            Rc::new(move || reset_open.set(false)) as Rc<dyn Fn()>
        };
        let confirm_reset = {
            let count = count.clone();
            let reset_open = reset_open.clone();
            Rc::new(move || {
                count.set(0);
                reset_open.set(false);
            }) as Rc<dyn Fn()>
        };
        let ask_details = {
            let details_open = details_open.clone();
            Rc::new(move || details_open.set(true)) as Rc<dyn Fn()>
        };
        let close_details = {
            let details_open = details_open.clone();
            Rc::new(move || details_open.set(false)) as Rc<dyn Fn()>
        };
        Self {
            count,
            reset_open,
            details_open,
            increment,
            decrement,
            ask_reset,
            cancel_reset,
            confirm_reset,
            ask_details,
            close_details,
        }
    }

    fn is_empty(&self) -> Derived<bool> {
        let count = self.count.clone();
        derived(move || count.get() == 0)
    }

    fn is_full(&self) -> Derived<bool> {
        let count = self.count.clone();
        derived(move || count.get() >= CAPACITY)
    }

    fn room_left(&self) -> String {
        match CAPACITY - self.count.get() {
            0 => "Full".to_owned(),
            left => format!("Room for {left} more"),
        }
    }
}

fusor::template!("web/index.html");
