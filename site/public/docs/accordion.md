# Accordion

A list of titles that open to show more, on native `<details>` elements. Adding it copies Accordion and AccordionItem.

```
npx tesso-ui add accordion
```

```
<Accordion single="{{ true }}">
  <AccordionItem title="When do I get paid?" open="{{ state.faq_open.clone() }}">
    <p>Two working days after your customer pays.</p>
  </AccordionItem>
  <AccordionItem title="Can I change an invoice after I send it?">
    <p>Yes, until it is paid. Your customer gets the new version.</p>
  </AccordionItem>
</Accordion>
```

## Accordion inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `single` | `bool` | `false` | Keeps only one item open at a time |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## AccordionItem inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | `&'static str` | `""` | The line people press |
| `live_title` | `Live<String>` | `String::new().into()` | A title that can change. It wins over `title` unless it is empty |
| `open` | `Signal<bool>` | `signal(false)` | Whether the item is open. Set it to open or close the item, or read it to know |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Keyboard

| Key | What it does |
| --- | --- |
| `Tab` | Moves to the next title, or into an open item |
| `Enter` / `Space` | Opens or closes the item |

## Notes

To start an item open, pass it a `signal(true)`.

`single` uses the `name` attribute of `<details>`. In a browser without it, more than one item can be open.

In browsers that support it, searching the page finds text in closed items and opens them.

Use an accordion for text most people skip. If everyone needs it, leave it on the page. To switch between views of the same size, use [Tabs](/docs/tabs).
