// npm start: starts the database if it isn't running, adds any missing tables, then serves
// the site and its API on http://localhost:5620. Vercel doesn't use this file.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { portOpen, startMysql, waitForPort } from "./mysql.mjs";

if (!process.env.DATABASE_URL) { console.error("No database yet. Run this first: npm run setup"); process.exit(1); }
const dbUrl = new URL(process.env.DATABASE_URL);
const dbPort = Number(dbUrl.port || 3306);
if (process.env.MYSQL_DATA && !(await portOpen(dbPort))) {
  console.log("Starting the database…");
  startMysql(process.env.MYSQL_BIN, process.env.MYSQL_DATA);
  await waitForPort(dbPort);
}

const { applySchema } = await import("./schema.mjs");
await applySchema();
const { handle } = await import("../api/_lib/router.mjs");

const ROOT = join(import.meta.dirname, "..");
const PORT = Number(process.env.PORT || 5620);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp4": "video/mp4" };

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (url.pathname === "/api" || url.pathname === "/api/") return await api(req, res, url);
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    if (path === "/admin") path = "/admin.html";
    // Only the pages and the folders a browser needs. Never .env, the server code or the database files.
    const allowed = /^\/[\w-]+\.html$/.test(path) || /^\/(js|css|asset)\/[^.][^\\]*$/.test(path);
    const file = normalize(join(ROOT, path));
    const ok = allowed && !path.includes("..") && TYPES[extname(file)] && await stat(file).then(s => s.isFile(), () => false);
    const body = await readFile(ok ? file : join(ROOT, "404.html"));
    res.writeHead(ok ? 200 : 404, { "content-type": ok ? TYPES[extname(file)] : TYPES[".html"], "cache-control": "no-store" });
    res.end(body);
  } catch (e) {
    console.error(e);
    res.writeHead(500).end();
  }
}).listen(PORT, "127.0.0.1", () => console.log(`\nASTITVA is running: http://localhost:${PORT}\nKeep this window open. Press Ctrl+C to stop.`))
  .on("error", (e) => {
    console.error(e.code === "EADDRINUSE" ? `Something is already using port ${PORT}. ASTITVA may already be open at http://localhost:${PORT}` : e);
    process.exit(1);
  });

async function api(req, res, url) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 5e6) { res.writeHead(413).end(); return; }
    chunks.push(c);
  }
  const headers = new Headers(Object.entries(req.headers).map(([k, v]) => [k, String(v)]));
  headers.set("x-real-ip", req.socket.remoteAddress || "");
  const reply = await handle(new Request(url, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
  res.writeHead(reply.status, Object.fromEntries(reply.headers));
  res.end(Buffer.from(await reply.arrayBuffer()));
}
