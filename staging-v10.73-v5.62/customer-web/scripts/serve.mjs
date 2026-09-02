import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const publicRoot = join(import.meta.dirname, "..", "public");
const prefix = "/functions/v1/city-center-customer-web";
const port = Number(process.env.PORT || 4173);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".webp": "image/webp" };

createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  let pathname = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname;
  if (!pathname || pathname === "/") pathname = "/index.html";
  const relative = normalize(pathname).replace(/^[/\\]+/, "");
  if (relative.includes("..")) {
    response.writeHead(404).end("Not found");
    return;
  }
  try {
    const body = await readFile(join(publicRoot, relative));
    response.writeHead(200, { "content-type": types[extname(relative)] || "application/octet-stream", "cache-control": "no-store", "x-city-center-environment": "staging" });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`City Center customer preview: http://127.0.0.1:${port}${prefix}/`);
});
