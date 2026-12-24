// Static origin whose every response has unique bytes, so no proxy can serve a
// transform from a cache keyed by the source's content. The pixels never change:
// a JPEG gets a COM segment after SOI, a PNG a tEXt chunk after IHDR, each
// carrying a request counter.
import http from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { crc32 } from "node:zlib";
const dir = process.argv[2];
const types = { jpg: "image/jpeg", png: "image/png" };
const files = Object.fromEntries(
  readdirSync(dir).map((f) => [
    "/" + f,
    { body: readFileSync(dir + "/" + f), type: types[f.split(".").pop()] },
  ])
);
let hits = 0;
function unique(body, type, n) {
  const text = Buffer.from(`req-${n}-${process.pid}`);
  if (type === "image/jpeg") {
    const seg = Buffer.alloc(4);
    seg.writeUInt16BE(0xfffe, 0);
    seg.writeUInt16BE(text.length + 2, 2);
    return Buffer.concat([body.subarray(0, 2), seg, text, body.subarray(2)]);
  }
  const data = Buffer.concat([Buffer.from("Comment\0"), text]);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write("tEXt", 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  const afterIhdr = 8 + 8 + 13 + 4;
  return Buffer.concat([body.subarray(0, afterIhdr), head, data, crc, body.subarray(afterIhdr)]);
}
http
  .createServer((req, res) => {
    const f = files[req.url.split("?")[0]];
    if (req.url === "/__hits") return res.end(String(hits));
    if (!f) {
      res.statusCode = 404;
      return res.end();
    }
    hits++;
    const body = unique(f.body, f.type, hits);
    res.writeHead(200, { "content-type": f.type, "content-length": body.length });
    res.end(body);
  })
  .listen(Number(process.argv[3] || 7000), "127.0.0.1");
