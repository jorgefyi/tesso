# Avatar

A picture of a person or a team. Their initials show when there is no picture, while it loads, and when it fails to load.

```
npx tesso-ui add avatar
```

```
<Avatar name='{{ "Ada Lovelace".into() }}' src='{{ "/ada.jpg".into() }}'></Avatar>
<Avatar name="{{ state.user_name.clone().into() }}" size="lg"></Avatar>
<Avatar name='{{ "Ines Moreau".into() }}' decorative="{{ true }}"></Avatar> Ines Moreau
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `name` | `Live<String>` | required | What screen readers say, and where the initials come from |
| `src` | `Live<String>` | `String::new().into()` | The address of the picture |
| `size` | `&'static str` | `"md"` | `sm`, `md`, or `lg`, as tall as a control of that size |
| `decorative` | `bool` | `false` | Hides it from screen readers, for when the name is in the text beside it |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Initials

| Name | Initials |
| --- | --- |
| Ada | A |
| Gabriel García Márquez | GM |
| Лев Толстой | ЛТ |
| 王小明 | 王 |

They are the first letters of the first and last word. A name in a script without capital letters, such as Chinese, Korean, or Arabic, gets one letter.

## Notes

The picture is cropped to a square. Use one at least twice as wide as it shows, so it stays sharp on dense screens.

`name` and `src` can follow a signal. When `src` changes, a picture that failed before does not keep the new one from showing.

For a logo or an illustration, use a plain `<img>`. For a symbol, use [Icon](/docs/icon).
