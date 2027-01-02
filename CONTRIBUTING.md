# Contributing

```bash
npm install
npm test
node bin/tesso.js --help
```

`npm test` needs Node and Rust. Building the site or the example also needs the Fusor CLI.

## Tests

CI runs all of these:

| Command | What it checks |
| --- | --- |
| `npm test` | The CLI, the registry, the docs, and the `dialog-a11y` crate |
| `cargo test --manifest-path site/Cargo.toml --lib` | The Rust inside the components, without a browser |
| `node scripts/smoke-e2e.mjs` | A new Fusor app with every component: `add`, `check`, `doctor`, a real build, then `remove` |
| `npm test` in `e2e/` | The built site in Chromium with Playwright, WCAG 2.1 AA with axe in both themes, and how each component looks |

The smoke test needs the Fusor CLI at the version you pass, `--fusor 0.1.7` or `--fusor 0.1.11` (the default). Add `--check-only` to run `cargo check` instead, which does not need the CLI.

The browser tests read `site/dist`, so build the site first. In `site/`, run `fusor build`, then `node split-not-found.mjs`. Then in `e2e/`:

```bash
npm ci
npx playwright install chromium
npm test
```

The pictures in `e2e/screenshots/` show how each component looks in both themes. Text is drawn a little differently on each system, so they come from CI, and the test for them only runs on Linux.

If you change how a component looks, or add one, that test fails. CI then takes new pictures and keeps them with the run. Put them in place with the GitHub CLI, look at each change, and commit the ones you meant:

```bash
rm -r e2e/screenshots
gh run download <run id> --name screenshots --dir e2e/screenshots
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/`, `bin/` | The CLI |
| `registry/*.json` | The components `tesso add` reads |
| `registry/_wave1/`, `registry/_wave2/` | Component sources |
| `registry/_screens/` | Screen sources. A screen is a whole page made of components |
| `registry/_shared/` | Rust files that more than one component ships |
| `site/` | tesso.fyi, a Fusor app that uses Tesso |
| `e2e/` | Browser and accessibility tests for the built site |
| `scripts/` | The registry packer and the smoke test |
| `examples/counter-themed/` | An app on the minimum Fusor version, 0.1.7 |
| `examples/editor/` | Fusor's editor example with Tesso, on Fusor 0.1.11 |

## Change a component

Edit its source in `registry/_wave1/` or `registry/_wave2/`. For `button`, `card`, and `dialog`, edit the copies in `site/`. Then rebuild the registry files:

```bash
node scripts/pack.mjs
```

That fills in the file contents and CSS, and adds a fingerprint of each new version to `history`. `tesso update` uses it to tell an old copy from an edited one, so never remove entries. Edit the other JSON fields, such as the description and minimum versions, by hand. If you changed an input, update its table in `site/public/docs/`. The tests compare the two.

Then copy the result into the site and the examples. From the repo root, with the full path to `registry/`:

```bash
node bin/tesso.js update --cwd site --registry "$PWD/registry"
```

Tokens listed in `ADDED_TOKEN_IDS` are not in older token files, so give them a fallback: `var(--control-md, 2.25rem)`. Without one, `tesso add` refuses to install the component there.

Mix two colors with `color-mix(in oklab, …)`. In `oklch`, a gray counts as hue 0 and turns the result pink.

Component templates do not contain inline SVG, because [Fusor #38](https://github.com/fusor-rs/fusor/issues/38) can fail the build.

### The look

- `--primary` is for the main action and for whatever is current.
- The current tab, page, or row sits on a line as thick as `--thread`, in `--primary`.
- Controls are `--control-sm`, `--control-md`, or `--control-lg` tall, with `--corner-tight` corners. Containers use `--radius`.
- Borders separate things. Only what floats has a shadow: menus, dialogs, toasts.
- No gradients.

## Change the site

Docs pages come from `site/public/docs/*.md`, with demos in `site/docs-demos/`. The landing page shows the button's real source from the registry. After you edit a page, a demo, the button, or a component's description, run this in `site/`:

```bash
npm run docs
```

It also writes `site/public/llms.txt`, an index of the docs for language models, and `site/public/llms-full.txt`, every page in one file. Commit both, and do not edit them by hand.

To run the site, install Fusor 0.1.11, then in `site/`:

```bash
npm install
fusor install
fusor dev
```

Every page is in `site/web/index.html`, and the path decides which one shows. A new page also needs its name in the `rewrites` of both `vercel.json` files. After a build, `split-not-found.mjs` moves the not-found page to `404.html`.

The build hook, `build-registry.mjs`, publishes the registry at `/r/` and copies the token check from `src/` to `/check/`, so the landing page runs the same code as the CLI. Neither copy is committed.

## Deploy

Pull requests get a preview. A push to main does not deploy. Production deploys in two ways:

- **Site only:** run the Deploy workflow on `main`, from the Actions tab or with `gh workflow run deploy.yml --ref main`.
- **Release:** push a `v*` tag. Do this when the npm package changes.

The registry at `/r` ships with the site, so either one also publishes component changes on main. If the docs on main describe a new CLI feature, publish that version to npm first.

[`deploy.yml`](.github/workflows/deploy.yml) builds the site with Fusor and uploads the result to Vercel. It needs the repository secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`, and skips the deploy if one is missing. The Vercel project root is `site`. Keep the root `vercel.json` in step with `site/vercel.json`. Only `outputDirectory` differs.

## Fusor notes

Fusor behavior that shaped the code:

- `fusor add` cannot copy component source, so `tesso add` does it ([#24](https://github.com/fusor-rs/fusor/issues/24)).
- Component tags cannot take `on:click`. Pass a callback input, or put the listener on a native element inside the component ([#25](https://github.com/fusor-rs/fusor/issues/25)).
- There is no element ref, so Dialog finds its `<dialog>` by `[data-tesso-dialog]` when it opens ([#27](https://github.com/fusor-rs/fusor/issues/27)).
- `fusor build` fails on a fresh machine until you run `fusor install` ([#29](https://github.com/fusor-rs/fusor/issues/29)).
- A newer Fusor CLI refuses an older `fusor-build` pin, so CI installs 0.1.7 for the example and 0.1.11 for the site.
- A literal component attribute is `&str`, not `String`.
- `bind` needs an `<input>` whose `type` is written in the template. Input takes its type as an input, so it handles the events itself and follows the same rules as `bind`.
- Set `display` on `.tesso-dialog[open]` only. On `dialog` itself it would show a closed dialog.
