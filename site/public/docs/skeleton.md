# Skeleton

A placeholder in the shape of content that is still loading.

```
npx tesso-ui add skeleton
```

```
<Skeleton shape="circle"></Skeleton>
<Skeleton width="12rem"></Skeleton>
<Skeleton shape="rect"></Skeleton>
```

## Inputs

| Input | Type | Default | What it does |
| --- | --- | --- | --- |
| `shape` | `&'static str` | `"text"` | `text`, `rect`, or `circle` |
| `width` | `&'static str` | `""` | Any CSS length |
| `height` | `&'static str` | `""` | Any CSS length |
| `class` | `&'static str` | `""` | Extra classes added to the root element |

## Accessibility

Screen readers skip skeletons. Put `aria-busy="true"` on the region that is loading. The pulse stops when the system asks for reduced motion.
