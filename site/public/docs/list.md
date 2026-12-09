# List

`tesso list` prints the components available from the same registry `add` uses. The default is `https://tesso.fyi/r/`. Against the hosted registry it reads `/r/index.json`, which names the components and does not repeat their file contents. A local folder is scanned for `*.json` instead.

```
npx tesso-ui list
npx tesso-ui list --registry ../registry
```

`--registry` takes a base URL or a local folder. `tesso.config.json` can set the same `registry` value. The flag wins. If the registry cannot be reached, list fails and names the URL.

Wave 2 components (`select`, `radio-group`, `tabs`, `toast`, `progress`, `link`, `skeleton`) require `tesso-ui` 0.5.0 and Fusor 0.1.7. See [Add](/docs/add) to copy one into the app.
