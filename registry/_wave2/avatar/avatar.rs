//! Avatar copied by `tesso add avatar`.
//!
//! A person's or team's picture. `name` is what screen readers say, and its
//! initials show while there is no picture, while one loads, and when it fails
//! to load. `src` is the picture's address. Both are `Live<String>`, so end
//! them with `.into()`.
//!
//! `size` is `sm`, `md` (default), or `lg`, as tall as the controls of that
//! size. Set `decorative` when the name is in the text beside it, so screen
//! readers do not say it twice. `class` adds your own classes.

use fusor::prelude::*;

use crate::live::Live;

#[derive(FromInputs)]
pub struct Avatar {
    #[input]
    name: Live<String>,
    #[input(default = String::new().into())]
    src: Live<String>,
    #[input(default = "md")]
    size: &'static str,
    #[input(default = false)]
    decorative: bool,
    /// Extra classes for the root element.
    #[input(default = "")]
    class: &'static str,
    /// The last `src` the browser finished with, and whether it loaded.
    #[local(init = signal((String::new(), false)))]
    settled: Signal<(String, bool)>,
}

impl Avatar {
    fn classes(&self) -> String {
        let mut out = String::from("tesso-avatar");
        match self.size {
            "sm" => out.push_str(" tesso-avatar-sm"),
            "lg" => out.push_str(" tesso-avatar-lg"),
            _ => {}
        }
        if !self.class.is_empty() {
            out.push(' ');
            out.push_str(self.class);
        }
        out
    }

    fn is_hidden(&self) -> bool {
        self.decorative || self.name.get().trim().is_empty()
    }

    fn role(&self) -> Option<&'static str> {
        (!self.is_hidden()).then_some("img")
    }

    fn aria_label(&self) -> Option<String> {
        (!self.is_hidden()).then(|| self.name.get())
    }

    fn aria_hidden(&self) -> Option<&'static str> {
        self.is_hidden().then_some("true")
    }

    fn initials(&self) -> String {
        initials(&self.name.get())
    }

    fn image(&self) -> Option<String> {
        Some(self.src.get()).filter(|src| !src.is_empty())
    }

    fn has_loaded(&self) -> bool {
        self.image().is_some_and(|src| self.settled.get() == (src, true))
    }

    fn image_hidden(&self) -> bool {
        self.image().is_none_or(|src| self.settled.get() == (src, false))
    }

    fn settle(&self, loaded: bool) {
        self.settled.set((self.src.get(), loaded));
    }
}

/// The first letters of the first and last word. Scripts without capital
/// letters, such as Chinese or Arabic, get one letter, because two either do
/// not fit or join into something else.
fn initials(name: &str) -> String {
    let mut words = name.split_whitespace().filter_map(first_letter);
    let Some(first) = words.next() else {
        return name.trim().chars().take(1).collect();
    };
    let last = words.next_back().filter(|last| stands_alone(&first) && stands_alone(last));
    format!("{first}{}", last.unwrap_or_default()).to_uppercase()
}

/// A word's first letter or digit, with any accents written after it.
fn first_letter(word: &str) -> Option<String> {
    let start = word.find(char::is_alphanumeric)?;
    let mut rest = word[start..].chars();
    let letter = rest.next()?;
    let accents = rest.take_while(|next| matches!(next, '\u{300}'..='\u{36f}'));
    Some(std::iter::once(letter).chain(accents).collect())
}

fn stands_alone(letter: &str) -> bool {
    letter.chars().next().is_some_and(|c| c.is_uppercase() || c.is_lowercase() || c.is_ascii_digit())
}

fusor::template!("web/components/avatar.html");

#[cfg(test)]
mod tests {
    use super::initials;

    #[test]
    fn one_word_gives_one_letter() {
        assert_eq!(initials("Ada"), "A");
        assert_eq!(initials("  ada  "), "A");
        assert_eq!(initials("ada@example.com"), "A");
    }

    #[test]
    fn several_words_give_the_first_and_the_last() {
        assert_eq!(initials("Ines Moreau"), "IM");
        assert_eq!(initials("Gabriel José de la Concordia García Márquez"), "GM");
        assert_eq!(initials("mary-jane o'neil"), "MO");
        assert_eq!(initials("Team 42"), "T4");
    }

    #[test]
    fn punctuation_is_not_an_initial() {
        assert_eq!(initials("\"Bob\" (Acme)"), "BA");
        assert_eq!(initials("Copper & Pine"), "CP");
        assert_eq!(initials("Atlas -"), "A");
    }

    #[test]
    fn other_scripts_with_capitals_work_the_same() {
        assert_eq!(initials("Лев Толстой"), "ЛТ");
        assert_eq!(initials("σωκράτης πλάτων"), "ΣΠ");
        assert_eq!(initials("Élodie Ångström"), "ÉÅ");
        assert_eq!(initials("E\u{301}lodie Roux"), "E\u{301}R");
    }

    #[test]
    fn scripts_without_capitals_give_one_letter() {
        assert_eq!(initials("王小明"), "王");
        assert_eq!(initials("山田 太郎"), "山");
        assert_eq!(initials("김 민수"), "김");
        assert_eq!(initials("محمد علي"), "م");
        assert_eq!(initials("Ada 王"), "A");
    }

    #[test]
    fn a_name_without_letters_keeps_its_first_sign() {
        assert_eq!(initials("🦀 🦀"), "🦀");
        assert_eq!(initials("   "), "");
        assert_eq!(initials(""), "");
    }
}
