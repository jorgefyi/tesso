# Editor

[Fusor's editor example](https://github.com/fusor-rs/fusor/tree/main/examples/editor), rebuilt with Tesso's Field, Input, Textarea, Button, and Card. Two views edit one draft, saves run in the background, and the server can reject a field. It runs on Fusor 0.1.11 and uses `fusor-std` for the form.

## Run it

You need Rust, Node 20.11 or newer, and the Fusor 0.1.11 CLI. In this folder:

```bash
npm install
fusor install
fusor build
node server.mjs
```

Open <http://127.0.0.1:4180/editor/project>. A save takes 900 ms. Change the title to Friday, press Enter, and type Monday before the save finishes: Friday is confirmed, and Monday stays in your draft. The title `Reserved` is rejected by the server.

## Where to look

| Path | What it shows |
| --- | --- |
| `web/views.html` | The form, with each `TextField` passed to a control and its message passed to a Field |
| `src/views.rs` | The values that turn buttons off and fill in error messages |
| `src/session.rs`, `src/api.rs`, `backend.mjs` | Fusor's own form, transport, and demo server, unchanged |

Based on code from the Fusor project, under the [MIT License](https://github.com/fusor-rs/fusor/blob/main/LICENSE), copyright (c) 2026 fusor contributors.
