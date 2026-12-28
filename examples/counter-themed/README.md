# Shift counter

A Fusor 0.1.7 app that uses Tesso tokens, the Tailwind bridge, and copies of Button, Card, Dialog, and Theme Toggle.

## Run it

You need Rust, Node 20 or newer, and the Fusor 0.1.7 CLI. In this folder:

```bash
npm install
fusor install
fusor dev
```

## Where to look

| Path | What it shows |
| --- | --- |
| `public/tokens.css` | The tokens. Change a value and reload |
| `web/index.html` | Stylesheet links, the dark mode script, footer slots, buttons that turn off, and one dialog that opens another |
| `web/app.css` | The Tailwind bridge, which makes `bg-accent` read `--accent` |
| `src/app.rs` | The signals and callbacks the components take |
