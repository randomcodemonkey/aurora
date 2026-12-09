const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = "/catalog";
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  fs.stat(file, (err, stat) => {
    const target = !err && stat.isDirectory() ? path.join(file, "index.html") : file;
    const stream = fs.createReadStream(target);
    stream.on("error", () => res.writeHead(404).end("Not found"));
    stream.on("open", () => {
      res.writeHead(200, { "Content-Type": types[path.extname(target)] || "application/octet-stream" });
      stream.pipe(res);
    });
  });
}).listen(80, "0.0.0.0");
