// Serves the built example and its in-memory backend. Local demo only.
import fs from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { projectBackend } from "./backend.mjs";

const dist = path.join(import.meta.dirname, "dist");
const port = Number(process.env.PORT ?? 4180);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm" };
const backend = projectBackend();

const server = createServer(async (req, res) => {
  if (await backend.handle(req, res)) return;
  const { pathname } = new URL(req.url, "http://localhost");
  if (!pathname.startsWith("/editor/")) return res.writeHead(302, { location: "/editor/project" }).end();
  const file = path.join(dist, pathname.slice("/editor/".length));
  const found = file.startsWith(dist + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
  // Paths without an extension are routes, so they get the app.
  if (!found && path.extname(pathname)) return res.writeHead(404).end();
  const served = found ? file : path.join(dist, "index.html");
  res.writeHead(200, { "content-type": types[path.extname(served)] ?? "application/octet-stream" });
  res.end(fs.readFileSync(served));
});
server.listen(port, "127.0.0.1", () => console.log(`Editor: http://127.0.0.1:${server.address().port}/editor/project`));
