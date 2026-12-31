// Serves one photo, with delays and faults, and counts the requests. Port 4802 is a proxy
// that accepts a connection and never answers.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const photo = readFileSync(process.argv[2]);
let hits = 0;
createServer(async (request, response) => {
  const url = new URL(request.url, "http://x");
  if (url.pathname === "/hits") return response.end(String(hits));
  hits++;
  if (url.pathname.startsWith("/dead")) return response.writeHead(404).end();
  if (url.pathname.startsWith("/hang")) return;
  await new Promise((done) => setTimeout(done, Number(url.searchParams.get("ms") ?? 0)));
  response.writeHead(200, { "content-type": "image/jpeg" }).end(photo);
}).listen(4801);
createServer(() => {}).listen(4802);
