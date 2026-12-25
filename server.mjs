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

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=86400",
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

  if (urlPath === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  // Serve studio product photos from /uploads/
  if (urlPath.startsWith("/uploads/")) {
    const rel = urlPath.slice("/uploads/".length);
    const full = path.resolve(UPLOADS_DIR, rel);
    if (full.startsWith(UPLOADS_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      sendFile(res, full);
      return;
    }
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  // Serve built frontend static assets
  const candidate = path.resolve(DIST_DIR, urlPath.replace(/^\/+/, ""));
  if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate);
    return;
  }

  // SPA fallback to index.html
  const indexHtml = path.join(DIST_DIR, "index.html");
  if (fs.existsSync(indexHtml)) {
    sendFile(res, indexHtml);
    return;
  }

  res.writeHead(500);
  res.end("Frontend build missing");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Katalo server listening on port ${PORT}`);
});
