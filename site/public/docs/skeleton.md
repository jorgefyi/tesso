# Skeleton

CSS pulse placeholder for content that is still loading. `shape` is `text` (the default, one line), `rect`, or `circle`. `width` and `height` take any CSS length and override the shape's size. Skeletons are `aria-hidden`, so mark the loading region with `aria-busy="true"` or pair it with a Spinner label. The pulse stops when `prefers-reduced-motion: reduce`.

```
<Skeleton shape="circle"></Skeleton>
<Skeleton width="12rem"></Skeleton>
<Skeleton shape="rect"></Skeleton>
```
