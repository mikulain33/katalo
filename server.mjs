import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, "frontend", "dist");
const UPLOADS_DIR = path.join(__dirname, "backend", "uploads");
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=86400",
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  // Enforce HTTPS redirect behind Cloud Run TLS proxy
  const proto = req.headers["x-forwarded-proto"];
  const host = req.headers.host;
  if (proto === "http" && host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    res.writeHead(301, { Location: `https://${host}${req.url || "/"}`, ...SECURITY_HEADERS });
    res.end();
    return;
  }

  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

  if (urlPath === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json", ...SECURITY_HEADERS });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  if (urlPath.startsWith("/uploads/")) {
    const rel = urlPath.slice("/uploads/".length);
    const full = path.resolve(UPLOADS_DIR, rel);
    if (full.startsWith(UPLOADS_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      sendFile(res, full);
      return;
    }
    res.writeHead(404, SECURITY_HEADERS);
    res.end("Not found");
    return;
  }

  const candidate = path.resolve(DIST_DIR, urlPath.replace(/^\/+/, ""));
  if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate);
    return;
  }

  const indexHtml = path.join(DIST_DIR, "index.html");
  if (fs.existsSync(indexHtml)) {
    sendFile(res, indexHtml);
    return;
  }

  res.writeHead(500, SECURITY_HEADERS);
  res.end("Frontend build missing");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Katalo server listening on port ${PORT}`);
});
