# Init

`tesso init` writes `tesso.config.json` and the CSS file named by `outFile` (default `public/tokens.css`) once, with the 41 starter tokens (colors, radius, and the structural ladder). If that CSS file already exists, init leaves it alone. `--force` replaces it.

It records an npm devDependency on `tesso-ui` as `^0.5.0`, and when `assets` is missing it sets `assets = { "/" = "public" }`. An existing `assets = "public"` string is left as it is, but Fusor 0.1.7 rejects it, so change it to the map. When Fusor sets `tailwind`, init writes an `@theme inline` bridge so utilities such as `bg-primary` follow `.dark`. A later init replaces the block marked `/* tesso:theme */` and leaves the rest of the file alone. No `tailwind` key means the stylesheet is left alone.

`tesso init --migrate` only renames `--ft-*` variables that have a matching token, and lists the names it left alone. Details are in the README migrate table.

Init does not call `fusor add` and does not add stylesheet links. See [Tokens](/docs/tokens) and [Wiring](/docs/wiring).
