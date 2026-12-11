import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const port = Number(process.argv[2] || 8124);
const root = process.argv[3] || "static";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

createServer((request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400);
    response.end("bad request");
    return;
  }
  if (pathname.endsWith("/")) pathname += "index.html";
  const file = normalize(join(root, pathname));
  if (!file.startsWith(normalize(root)) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404);
    response.end("not found");
    return;
  }
  const body = readFileSync(file);
  const type = types[extname(file)] || "application/octet-stream";
  const compressible = /text\/|javascript|json|svg/.test(type);
  const headers = { "content-type": type, "cache-control": "no-cache" };
  let output = body;
  if (compressible && (request.headers["accept-encoding"] || "").includes("gzip")) {
    output = gzipSync(body);
    headers["content-encoding"] = "gzip";
  }
  headers["content-length"] = output.length;
  response.writeHead(200, headers);
  response.end(output);
}).listen(port, "127.0.0.1", () => {
  console.log(`static gzip server listening on ${port}`);
});
