# Tokens

Tokens are 44 CSS variables in `public/tokens.css`. Components read them, so one edit changes every component that uses it. There is no build step: edit the file, run `check`, and commit it.

```
npx tesso-ui check
```

## Colors

Light values are on `:root` and dark values are on `.dark`. These are the starter values.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--background` | `oklch(94.5% 0 0)` | `oklch(14.5% 0 0)` | Page |
| `--foreground` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Body text |
| `--card` | `oklch(99% 0 0)` | `oklch(20.5% 0 0)` | Cards and panels |
| `--card-foreground` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Text on cards |
| `--popover` | `oklch(100% 0 0)` | `oklch(20.5% 0 0)` | Dialogs and toasts |
| `--popover-foreground` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Text on popovers |
| `--primary` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Main action |
| `--primary-foreground` | `oklch(98.5% 0 0)` | `oklch(20.5% 0 0)` | Text on primary, destructive, and the status colors |
| `--secondary` | `oklch(96% 0 0)` | `oklch(26.9% 0 0)` | Secondary action |
| `--secondary-foreground` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Text on secondary |
| `--muted` | `oklch(96% 0 0)` | `oklch(26.9% 0 0)` | Quiet surfaces |
| `--muted-foreground` | `oklch(43.9% 0 0)` | `oklch(70.8% 0 0)` | Captions and metadata |
| `--accent` | `oklch(96% 0 0)` | `oklch(26.9% 0 0)` | Hover surface for your own UI |
| `--accent-foreground` | `oklch(20.5% 0 0)` | `oklch(98.5% 0 0)` | Text on accent |
| `--destructive` | `oklch(57.7% 0.245 27.325)` | `oklch(70.4% 0.191 22.216)` | Danger action |
| `--border` | `oklch(88% 0 0)` | `oklch(26.9% 0 0)` | Lines and outlines |
| `--input` | `oklch(62% 0 0)` | `oklch(55% 0 0)` | Outlines of Input, Textarea, Select, and Switch. At least 3:1 on every surface |
| `--ring` | `oklch(55.6% 0 0)` | `oklch(55.6% 0 0)` | Focus ring |
| `--success` | `oklch(50.8% 0.118 165.612)` | `oklch(76.5% 0.177 163.223)` | Something worked |
| `--warning` | `oklch(55.5% 0.163 48.998)` | `oklch(82.8% 0.189 84.429)` | Something needs care |
| `--info` | `oklch(54.6% 0.245 262.881)` | `oklch(70.7% 0.165 254.624)` | Neutral notice |

## Contrast pairs

[check](/docs/cli) requires 4.5:1 (WCAG AA) for each of these pairs in both themes. The ratios are for the starter values.

| Text | Surface | Light | Dark |
| --- | --- | --- | --- |
| `--foreground` | `--background` | 15.25:1 | 18.96:1 |
| `--card-foreground` | `--card` | 17.41:1 | 17.16:1 |
| `--popover-foreground` | `--popover` | 17.91:1 | 17.16:1 |
| `--primary-foreground` | `--primary` | 17.16:1 | 17.16:1 |
| `--secondary-foreground` | `--secondary` | 15.95:1 | 14.48:1 |
| `--muted-foreground` | `--muted` | 6.94:1 | 5.83:1 |
| `--accent-foreground` | `--accent` | 15.95:1 | 14.48:1 |
| `--primary-foreground` | `--destructive` | 4.56:1 | 6.19:1 |

For the status colors, `check` warns instead of failing. It also warns when your file does not have them, because they are new in 0.9.0.

| Text | Surface | Light | Dark |
| --- | --- | --- | --- |
| `--primary-foreground` | `--success` | 5.14:1 | 9.27:1 |
| `--primary-foreground` | `--warning` | 4.84:1 | 10.43:1 |
| `--primary-foreground` | `--info` | 5.03:1 | 6.79:1 |

## Structure

These stay on `:root` and are the same in both themes.

| Token | Value | Used for |
| --- | --- | --- |
| `--space-1` | `0.25rem` | Gaps and padding |
| `--space-2` | `0.5rem` | Gaps and padding |
| `--space-3` | `0.75rem` | Gaps and padding |
| `--space-4` | `1rem` | Gaps and padding |
| `--space-5` | `1.25rem` | Gaps and padding |
| `--space-6` | `1.5rem` | Gaps and padding |
| `--type-xs` | `0.75rem` | Text size |
| `--type-sm` | `0.875rem` | Text size |
| `--type-base` | `1rem` | Text size |
| `--type-lg` | `1.125rem` | Text size |
| `--type-xl` | `1.25rem` | Text size |
| `--lead-tight` | `1.25` | Line height for titles and controls |
| `--lead-normal` | `1.5` | Line height for body text |
| `--track-tight` | `-0.005em` | Letter spacing |
| `--radius` | `0.625rem` | Cards, alerts, and dialogs. The other corners follow it |
| `--corner-tight` | `calc(var(--radius) - 2px)` | Fields, badges, and small buttons |
| `--corner-wide` | `calc(var(--radius) + 2px)` | Medium buttons and tab lists |
| `--corner-wider` | `calc(var(--radius) + 6px)` | Large buttons |
| `--duration` | `150ms` | Transition time |
| `--ease` | `ease-out` | Transition easing |
| `--disabled-opacity` | `0.55` | Disabled controls |

## Elevation

`--elevation` is the shadow on controls and cards. `--elevation-lg` is for dialogs and toasts. Both have their own `.dark` value, because a shadow does not show on a dark page.
