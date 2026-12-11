import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");

const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT) || 3001;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function send(res, code, body, headers = {}) {
  res.writeHead(code, {
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(body);
}

// Resuelve una URL a un archivo dentro de PUBLIC_DIR, bloqueando path traversal.
function safeResolve(urlPath) {
  const decoded = decodeURIComponent(urlPath);
  const resolved = path.resolve(PUBLIC_DIR, "." + path.posix.normalize("/" + decoded));
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

async function serveFile(res, filePath) {
  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      return serveFile(res, path.join(filePath, "index.html"));
    }
    const ext = path.extname(filePath).toLowerCase();
    const data = await fs.readFile(filePath);
    send(res, 200, data, { "Content-Type": MIME[ext] || "application/octet-stream" });
  } catch {
    send(res, 404, "404 Not Found", { "Content-Type": "text/plain; charset=utf-8" });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, "405 Method Not Allowed", { "Content-Type": "text/plain" });
  }

  if (url.pathname === "/health") {
    return send(res, 200, JSON.stringify({ status: "ok", uptime: process.uptime() }), {
      "Content-Type": "application/json; charset=utf-8",
    });
  }

  const filePath = safeResolve(url.pathname === "/" ? "/index.html" : url.pathname);
  if (!filePath) {
    return send(res, 403, "403 Forbidden", { "Content-Type": "text/plain" });
  }
  await serveFile(res, filePath);
});

server.listen(PORT, HOST, () => {
  console.log(`[chrome-uprising] serving on http://${HOST}:${PORT}`);
});