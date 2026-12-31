import http from "node:http";
import type { AddressInfo } from "node:net";
import { readdirSync, readFileSync, statSync } from "node:fs";
import type { NextApiRequest, NextApiResponse } from "next";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import handler from "../pages/api/versus/[...path]";

const recordings = "versus/recordings";
const ids = readdirSync(recordings)
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.replace(".json", ""));
const manifest = (id: string): Record<string, string> =>
  JSON.parse(readFileSync(`${recordings}/${id}.json`, "utf8"));

let origin: string;
const server = http.createServer((req, res) => {
  // what Next.js adds to a response, as far as this route uses it
  const response = Object.assign(res, {
    status(code: number) {
      res.statusCode = code;
      return res;
    },
  });
  void handler(req as NextApiRequest, response as unknown as NextApiResponse);
});

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());

/** Sends the path as it is, where `fetch` would tidy it up. */
const get = (path: string) =>
  new Promise<{ status?: number; headers: http.IncomingHttpHeaders; bytes: number }>(
    (resolve, reject) => {
      http
        .get(origin, { path }, (res) => {
          let bytes = 0;
          res.on("data", (chunk: Buffer) => (bytes += chunk.length));
          res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, bytes }));
        })
        .on("error", reject);
    }
  );

describe("the recorded pages of the comparisons", () => {
  it.each(ids)("answers every address of the %s page with its own file", async (id) => {
    for (const [path, stored] of Object.entries(manifest(id))) {
      const { status, bytes } = await get(`/versus-live/${id}${path}`);
      expect([path, status, bytes]).toEqual([
        path,
        200,
        statSync(`${recordings}/files/${stored}`).size,
      ]);
    }
  });

  it("sends a page as HTML that is neither cached nor listed by a search engine", async () => {
    const { status, headers } = await get("/versus-live/micro-image");
    expect(status).toBe(200);
    expect(headers["content-type"]).toBe("text/html; charset=utf-8");
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["x-robots-tag"]).toBe("noindex");
  });

  it.each([
    "/versus-live/missing",
    "/versus-live/micro-image/missing.js",
    "/versus-live/../../../package",
    "/versus-live/micro-image/../../../package.json",
    "/versus-live/micro-image/__proto__",
    "/api/versus/micro-image",
  ])("answers 404 to %s", async (path) => {
    expect((await get(path)).status).toBe(404);
  });
});
