# Icon

An icon in the color and place of the text around it. It comes with 50 from [Lucide](https://lucide.dev).

```
npx tesso-ui add icon
```

```
<Button variant="secondary"><Icon name="download"></Icon>Export</Button>
<Icon name="star" size="lg"></Icon>
<Icon name="lock" label="Private"></Icon>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `name` | `&'static str` | required | The icon, by its Lucide name |
| `size` | `&'static str` | `"md"` | `sm` is 14px, `md` is 16px, and `lg` is 20px |
| `label` | `&'static str` | `""` | What screen readers say. Without it they skip the icon |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Icons

`arrow-down`, `arrow-left`, `arrow-right`, `arrow-up`, `bell`, `calendar`, `check`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `chevrons-up-down`, `circle-alert`, `circle-check`, `circle-question-mark`, `clock`, `copy`, `download`, `ellipsis`, `ellipsis-vertical`, `external-link`, `eye`, `eye-off`, `file-text`, `folder`, `funnel`, `house`, `image`, `inbox`, `info`, `layout-grid`, `link`, `lock`, `log-out`, `mail`, `menu`, `minus`, `pencil`, `plus`, `refresh-cw`, `search`, `send`, `settings`, `star`, `trash-2`, `triangle-alert`, `upload`, `user`, `users`, `x`.

## Add your own

An icon is one CSS rule. Set `--icon` on `.tesso-icon-` and a name, in your own stylesheet. The image can be a file or a data URI, and only its shape counts, not its colors.

```css
.tesso-icon-rocket {
  --icon: url("/icons/rocket.svg");
}
```

```
<Icon name="rocket"></Icon>
```

A name without a rule shows a solid square.

## Notes

Most icons sit beside text that says the same thing, so leave `label` off. Set it when the icon is alone and means something. For an icon that is the only thing in a button, name the button instead, with `aria-label` on a native `<button class="tesso-button">`.

`name` cannot change while the app runs. To switch between two icons, put each in an `<If>` branch.

In forced colors, such as Windows high contrast, an icon keeps the color of the text beside it.

Lucide is under the ISC License, and some of its icons are under the MIT License. Both notices are in the CSS. Keep them there.
