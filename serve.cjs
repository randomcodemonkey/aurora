const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = "/catalog";
const aguiUrl = process.env.AGUI_URL || "";
const aguiToken = process.env.AGUI_TOKEN || "";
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

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

// Same-origin AG-UI proxy: the browser talks to /agui/run, this process adds
// the bearer token and forwards to the configured endpoint. That avoids
// cross-origin CORS and keeps the token out of the page.
function proxyAgui(req, res) {
  if (!aguiUrl) return json(res, 503, { success: false, error: "AGUI_URL is not configured for this container" });
  if (req.method !== "POST") return json(res, 405, { success: false, error: "POST only" });

  let upstream;
  try {
    upstream = new URL(aguiUrl);
  } catch {
    return json(res, 503, { success: false, error: `AGUI_URL is not a valid URL: ${aguiUrl}` });
  }

  const headers = {
    "Content-Type": req.headers["content-type"] || "application/json",
    Accept: "text/event-stream",
    Host: upstream.host,
  };
  if (aguiToken) headers.Authorization = `Bearer ${aguiToken}`;

  const proxyReq = http.request(
    {
      protocol: upstream.protocol,
      hostname: upstream.hostname,
      port: upstream.port || (upstream.protocol === "https:" ? 443 : 80),
      path: `${upstream.pathname}${upstream.search}`,
      method: "POST",
      headers,
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode || 502, {
        "Content-Type": upstreamRes.headers["content-type"] || "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      // Pipe as it arrives: SSE must not be buffered behind a JSON body.
      upstreamRes.pipe(res);
    },
  );
  proxyReq.on("error", (error) => {
    if (!res.headersSent) json(res, 502, { success: false, error: `AG-UI proxy: ${error.message}` });
    else res.end();
  });
  req.on("aborted", () => proxyReq.destroy());
  req.pipe(proxyReq);
}

http
  .createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end("Bad request");
      return;
    }

    if (pathname === "/agui/run") {
      proxyAgui(req, res);
      return;
    }
    if (pathname === "/agui/config") {
      json(res, 200, { configured: !!aguiUrl, endpoint: "/agui/run" });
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
        res.writeHead(200, {
          "Content-Type": types[path.extname(target)] || "application/octet-stream",
          "Cache-Control": "no-cache",
        });
        stream.pipe(res);
      });
    });
  })
  .listen(80, "0.0.0.0");
