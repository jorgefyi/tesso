# Tokens

Tokens are 52 CSS variables in `public/tokens.css`. Components read them, so one edit changes every component that uses it. There is no build step: edit the file, run `check`, and commit it.

```
npx tesso-ui check
```

## Colors

Light values are on `:root` and dark values are on `.dark`. These are the starter values.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--background` | `oklch(99.2% 0.002 262)` | `oklch(16.5% 0.012 262)` | Page |
| `--foreground` | `oklch(22% 0.015 262)` | `oklch(95% 0.005 262)` | Body text |
| `--card` | `oklch(100% 0 0)` | `oklch(19.5% 0.013 262)` | Cards and panels |
| `--card-foreground` | `oklch(22% 0.015 262)` | `oklch(95% 0.005 262)` | Text on cards |
| `--popover` | `oklch(100% 0 0)` | `oklch(22.5% 0.015 262)` | Menus, dialogs, and toasts |
| `--popover-foreground` | `oklch(22% 0.015 262)` | `oklch(95% 0.005 262)` | Text on popovers |
| `--primary` | `oklch(24% 0.015 262)` | `oklch(95% 0.005 262)` | Main action, and whatever is current |
| `--primary-foreground` | `oklch(99% 0.005 262)` | `oklch(17% 0.03 262)` | Text on primary |
| `--secondary` | `oklch(100% 0 0)` | `oklch(22.5% 0.015 262)` | Secondary action, with a `--border` outline |
| `--secondary-foreground` | `oklch(22% 0.015 262)` | `oklch(95% 0.005 262)` | Text on secondary |
| `--muted` | `oklch(97% 0.004 262)` | `oklch(21.5% 0.014 262)` | Quiet surfaces |
| `--muted-foreground` | `oklch(47% 0.018 262)` | `oklch(73% 0.016 262)` | Captions and metadata |
| `--accent` | `oklch(95% 0.006 262)` | `oklch(26% 0.017 262)` | Hover surface |
| `--accent-foreground` | `oklch(22% 0.015 262)` | `oklch(95% 0.005 262)` | Text on accent |
| `--destructive` | `oklch(51% 0.19 27)` | `oklch(72% 0.16 24)` | Danger action, and error text |
| `--destructive-foreground` | `oklch(99% 0.005 27)` | `oklch(17% 0.03 27)` | Text on destructive |
| `--border` | `oklch(90.5% 0.008 262)` | `oklch(30% 0.018 262)` | Lines and outlines |
| `--input` | `oklch(64% 0.016 262)` | `oklch(56% 0.02 262)` | Outlines of form controls. At least 3:1 on every surface |
| `--ring` | `var(--primary)` | `var(--primary)` | Focus ring |
| `--success` | `oklch(44% 0.1 158)` | `oklch(78% 0.13 158)` | Something worked |
| `--warning` | `oklch(50% 0.12 68)` | `oklch(82% 0.13 78)` | Something needs care |
| `--info` | `oklch(45% 0.09 232)` | `oklch(78% 0.09 232)` | Neutral notice |

## Contrast pairs

[check](/docs/cli) requires 4.5:1 (WCAG AA) for each of these pairs in both themes. The ratios are for the starter values.

| Text | Surface | Light | Dark |
| --- | --- | --- | --- |
| `--foreground` | `--background` | 16.92:1 | 16.65:1 |
| `--card-foreground` | `--card` | 17.31:1 | 15.81:1 |
| `--popover-foreground` | `--popover` | 17.31:1 | 14.78:1 |
| `--primary-foreground` | `--primary` | 15.99:1 | 16.54:1 |
| `--secondary-foreground` | `--secondary` | 17.31:1 | 14.78:1 |
| `--muted-foreground` | `--muted` | 6.26:1 | 7.33:1 |
| `--accent-foreground` | `--accent` | 14.96:1 | 13.43:1 |
| `--destructive-foreground` | `--destructive` | 6.15:1 | 7.23:1 |

Alerts, badges, and error messages use the status colors as text. For these pairs, `check` warns instead of failing.

| Text | Surface | Light | Dark |
| --- | --- | --- | --- |
| `--success` | `--card` | 7.38:1 | 9.64:1 |
| `--warning` | `--card` | 6.16:1 | 10.33:1 |
| `--info` | `--card` | 7.29:1 | 9.31:1 |
| `--destructive` | `--card` | 6.34:1 | 6.87:1 |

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
| `--space-8` | `2rem` | Gaps and padding |
| `--type-family` | `system-ui, sans-serif` | The font. Put yours first |
| `--type-xs` | `0.8125rem` | Text size |
| `--type-sm` | `0.875rem` | Text size |
| `--type-base` | `1rem` | Text size |
| `--type-lg` | `1.125rem` | Text size |
| `--type-xl` | `1.375rem` | Text size |
| `--type-2xl` | `1.75rem` | Text size |
| `--type-3xl` | `2.25rem` | Text size |
| `--lead-tight` | `1.25` | Line height for titles and controls |
| `--lead-normal` | `1.5` | Line height for body text |
| `--track-tight` | `-0.01em` | Letter spacing of titles |
| `--control-sm` | `1.75rem` | Height of small buttons |
| `--control-md` | `2.25rem` | Height of buttons and fields |
| `--control-lg` | `2.75rem` | Height of large buttons and fields |
| `--radius` | `0.625rem` | Cards, alerts, menus, and dialogs. The other corners follow it |
| `--corner-tight` | `calc(var(--radius) - 4px)` | Buttons and fields |
| `--corner-tightest` | `calc(var(--radius) - 7px)` | Checkboxes and badges |
| `--thread` | `2px` | Thickness of the line that marks the current tab, page, or row |
| `--duration` | `130ms` | Transition time |
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` | Transition easing |
| `--disabled-opacity` | `0.5` | Disabled controls |

## Elevation

Only things that float have a shadow. `--elevation` is a slight one, and `--elevation-lg` is for menus, dialogs, and toasts. Both have their own `.dark` value, because a shadow does not show on a dark page.

## Older token files

Your token file is yours, so a new version of Tesso never changes it. `check` warns about these tokens when a file does not have them, and components use a built-in value instead.

- New in 0.10.0: `--destructive-foreground`, `--space-8`, `--type-family`, `--type-2xl`, `--type-3xl`, `--control-sm`, `--control-md`, `--control-lg`, `--corner-tightest`, and `--thread`
- New in 0.9.0: `--success`, `--warning`, and `--info`

Components no longer use `--corner-wide` and `--corner-wider`. Remove them if your own styles do not use them.
