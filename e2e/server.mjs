/** Serves site/dist the way the deployed site does. Build the site first. */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const dist = path.resolve(import.meta.dirname, "../site/dist");
const port = Number(process.env.PORT ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

function resolve(url) {
  const notFound = { status: 404, file: path.join(dist, "404.html") };
  let pathname;
  try {
    pathname = decodeURIComponent(url.split(/[?#]/)[0]);
  } catch {
    return notFound;
  }
  if (pathname.includes("\0")) return notFound;
  const target = path.join(dist, pathname);
  // `..` must not reach files outside the site.
  if (target !== dist && !target.startsWith(dist + path.sep)) return notFound;
  for (const file of [target, path.join(target, "index.html")]) {
    if (isFile(file)) return { status: 200, file };
  }
  // Every docs page is in index.html, which picks one from the path.
  if (/^\/docs\/./.test(pathname) && !path.extname(pathname)) {
    return { status: 200, file: path.join(dist, "index.html") };
  }
  return notFound;
}

for (const name of ["index.html", "404.html"]) {
  if (!isFile(path.join(dist, name))) {
    console.error(`site/dist/${name} is missing. In site/, run: fusor build, then node split-not-found.mjs`);
    process.exit(1);
  }
}

http
  .createServer((request, response) => {
    const { status, file } = resolve(request.url);
    fs.readFile(file, (error, body) => {
      if (error) {
        response.writeHead(500).end();
        return;
      }
      response.writeHead(status, {
        "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
        "cache-control": "no-store",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    });
  })
  .listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
