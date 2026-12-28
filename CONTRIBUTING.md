# Contributing

```bash
npm install
npm test
node bin/tesso.js --help
```

`npm test` needs Node and Rust. Building the site or the example also needs the Fusor CLI.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/`, `bin/` | The CLI |
| `registry/*.json` | The components `tesso add` reads |
| `registry/_wave1/`, `registry/_wave2/` | Component sources |
| `site/` | tesso.fyi, a Fusor app that uses Tesso |
| `examples/counter-themed/` | An app on the minimum Fusor version, 0.1.7 |

## Change a component

Edit its source in `registry/_wave1/` or `registry/_wave2/`. For `button`, `card`, and `dialog`, edit the copies in `site/`. Then rebuild the registry files:

```bash
node scripts/pack.mjs
```

That fills in the file contents and CSS. Edit the other JSON fields, such as the description and minimum versions, by hand. If you changed an input, update its table in `site/public/docs/`. The tests compare the two.

Mix two colors with `color-mix(in oklab, …)`. In `oklch`, a gray counts as hue 0 and turns the result pink.

Component templates do not contain inline SVG, because [Fusor #38](https://github.com/fusor-rs/fusor/issues/38) can fail the build.

## Change the site

Docs pages come from `site/public/docs/*.md`, with demos in `site/docs-demos/`. The landing page shows the button's real source from the registry. After you edit a page, a demo, or the button, run this in `site/`:

```bash
npm run docs
```

To run the site, install Fusor 0.1.9, then in `site/`:

```bash
npm install
fusor install
fusor dev
```

Every page is in `site/web/index.html`, and the path decides which one shows. A new page also needs its name in the `rewrites` of both `vercel.json` files. After a build, `split-not-found.mjs` moves the not-found page to `404.html`.

The build hook, `build-registry.mjs`, publishes the registry at `/r/` and copies the token check from `src/` to `/check/`, so the landing page runs the same code as the CLI. Neither copy is committed.

## Deploy

`git.deploymentEnabled` is `false` in both [`vercel.json`](vercel.json) and [`site/vercel.json`](site/vercel.json). That turns off Vercel's automatic Git deployments, so a push to main does not deploy to production. Pull requests get a preview. Production deploys in two ways:

- **Site only:** run the Deploy workflow on `main`, from the Actions tab or with `gh workflow run deploy.yml --ref main`. It needs no version or tag.
- **Release:** push a `v*` tag. Do this when the npm package changes.

The registry at `/r` ships with the site, so either one also publishes component changes on main. If the docs on main describe a new CLI feature, publish that version to npm first.

All deploys use `vercel build` and `vercel deploy --prebuilt` from [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

The Vercel project root is `site`. `site/vercel.json` sets `outputDirectory` to `dist` and rewrites `/docs/*` component and guide pages to `/index.html`. Docs pages that moved redirect to their new page. A file that exists, including `/r/button.json`, is served as itself. Any other path is `404.html`. The root `vercel.json` is the same rule for an import that has not set the root directory yet, with output `site/dist`.

The deploy job checks `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. If any one is missing it prints a notice and exits 0, so CI stays green until those secrets exist. The site pins Fusor 0.1.9. Deploy and the site CI job install that CLI with `curl -fsSL https://fusor.build/install.sh | sh -s -- v0.1.9`. CI builds the example on Fusor 0.1.7 and the site on Fusor 0.1.9.

To connect the project:

1. Import `jorgefyi/tesso` at [vercel.com/new](https://vercel.com/new). Set the Root Directory to `site`, the Framework Preset to Other, the Output Directory to `dist`, and leave the build command empty. The workflow builds with Fusor, then `vercel build` only packages `dist`.
2. In Project Settings, then Git, confirm automatic deployments are off. `vercel.json` already sets `git.deploymentEnabled` to false. A push to main does not create a production deployment.
3. Add the domain `tesso.fyi` under Project Settings, then Domains. At the registrar, point the apex at Vercel with an A record `76.76.21.21` and point `www` at `cname.vercel-dns.com`. Use the records the domain page shows if they differ.
4. The org id and project id are in `.vercel/project.json` after `vercel link` (`orgId`, `projectId`). The same values are Project Settings, then General, Project ID, and Team Settings, then General, Team ID. Create a token under Account Settings, then Tokens.
5. Add those three values as GitHub Actions repository secrets named `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. The next pull request deploys a preview. Pushing a `v*` tag, or running the workflow on `main`, deploys production.

## Fusor notes

Fusor behavior that shaped the code:

- [fusor-rs/fusor#20](https://github.com/fusor-rs/fusor/issues/20) — `assets-build` is an argv array, not a shell command. The clearer error for a bad value is fixed in Fusor 0.1.6. The site sets `assets-build = ["node", "build-registry.mjs"]`. `tesso init` does not set that hook, and it still removes a hook that is exactly `npx tesso-ui build` or `npx fusor-tokens build`.
- [fusor-rs/fusor#24](https://github.com/fusor-rs/fusor/issues/24) — still open. `fusor add` cannot copy component source, so `tesso add` does it.
- [fusor-rs/fusor#25](https://github.com/fusor-rs/fusor/issues/25) — still open. Component tags cannot take `on:click`. Pass a callback input, or put the listener on a native element inside the component.
- [fusor-rs/fusor#27](https://github.com/fusor-rs/fusor/issues/27) — still open. There is no element ref. Dialog finds its `<dialog>` with `[data-tesso-dialog]` once when it opens. The same issue covers `web-sys`: fusor-core doesn't enable `HtmlDialogElement`, so `add dialog` adds it.
- [fusor-rs/fusor#29](https://github.com/fusor-rs/fusor/issues/29) — still open. `fusor build` doesn't download its tools. On a fresh machine it exits until you run `fusor install`.
- [fusor-rs/fusor#52](https://github.com/fusor-rs/fusor/issues/52) — default values for `#[input]` shipped in Fusor 0.1.7 ([#56](https://github.com/fusor-rs/fusor/pull/56)). Button's `variant` and `size` default to `primary` and `md`. `Option<&str>` only omits the HTML attribute; that shipped in Fusor 0.1.6. Dialog uses it for `aria-labelledby` and `aria-describedby`.
- [fusor-rs/fusor#53](https://github.com/fusor-rs/fusor/issues/53) — the Fusor 0.1.6 install script's Tailwind download does not run on glibc hosts such as GitHub's Ubuntu runners. Fusor 0.1.7 fixes that ([#57](https://github.com/fusor-rs/fusor/pull/57)). The 0.1.7 check installs the CLI with `curl -fsSL https://fusor.build/install.sh | sh -s -- v0.1.7`, because a newer CLI refuses a 0.1.7 `fusor-build` pin. The site and the deploy job use `sh -s -- v0.1.9`.
- An author `display` rule on `dialog` overrides the user-agent rule `dialog:not([open]) { display: none }`. Dialog sets `display` only on `.tesso-dialog[open]`.
- A literal component attribute is `&str`, not `String`.
