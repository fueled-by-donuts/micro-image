import http from "http";
import type { AddressInfo } from "net";
import { afterAll, beforeAll, beforeEach, describe, it, expect, vi } from "vitest";
import type { NextApiHandler, NextApiRequest, NextApiResponse } from "next";

interface Recorded {
  status?: number;
  body?: unknown;
  ended: boolean;
}

function makeRes() {
  const recorded: Recorded = { ended: false };
  const res = {
    status(code: number) {
      recorded.status = code;
      return res;
    },
    json(body: unknown) {
      recorded.body = body;
      recorded.ended = true;
      return res;
    },
    end() {
      recorded.ended = true;
      return res;
    },
  };
  return { res: res as unknown as NextApiResponse, recorded };
}

function makeReq(method: string, query: Record<string, string> = {}): NextApiRequest {
  return { method, query } as unknown as NextApiRequest;
}

/** Requests each server received, as "METHOD /path". */
let received: string[] = [];
/** Paths whose bodies the client hung up on before they finished. */
let abandoned: string[] = [];

/**
 * `/size/<n>` sends that content-length and never finishes the body, so a handler
 * that read it would hang. `/size/none` sends no length, `/to?url` redirects.
 */
function listen(): Promise<http.Server> {
  const server = http.createServer((req, res) => {
    received.push(`${req.method} ${req.url}`);
    const url = new URL(req.url!, "http://localhost");

    if (url.pathname === "/to") {
      res.writeHead(302, { location: url.search.slice(1) }).end();
      return;
    }

    const size = url.pathname.split("/")[2]!;
    // the hang-up can land after the next test has started, so it counts for the test that asked
    const abandonedByThisTest = abandoned;
    res.on("close", () => {
      if (!res.writableFinished) abandonedByThisTest.push(url.pathname);
    });
    res.writeHead(200, size === "none" ? {} : { "content-length": size });
    res.write("x");
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const originOf = (server: http.Server) =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

let site: http.Server;
let internal: http.Server;
let handler: NextApiHandler;
let ORIGINAL: string;
let PROCESSED: string;

beforeAll(async () => {
  [site, internal] = await Promise.all([listen(), listen()]);
  // only `site` is one of the docs' own services
  vi.stubEnv("NEXT_PUBLIC_DOCS_URL", originOf(site));
  handler = (await import("../pages/api/meta")).default;
  ORIGINAL = `${originOf(site)}/size/100000`;
  PROCESSED = `${originOf(site)}/size/25000`;
});

afterAll(() => {
  vi.unstubAllEnvs();
  for (const server of [site, internal]) {
    server.closeAllConnections();
    server.close();
  }
});

beforeEach(() => {
  received = [];
  abandoned = [];
});

describe("/api/meta — happy path", () => {
  it("returns both content lengths", async () => {
    const { res, recorded } = makeRes();

    await handler(makeReq("GET", { originalSrc: ORIGINAL, currentSrc: PROCESSED }), res);

    expect(recorded.status).toBe(200);
    expect(recorded.body).toEqual({
      original: { src: ORIGINAL, contentLength: 100000 },
      processed: { src: PROCESSED, contentLength: 25000 },
    });
  });

  it("abandons both bodies, since it only reads headers", async () => {
    const { res } = makeRes();

    await handler(makeReq("GET", { originalSrc: ORIGINAL, currentSrc: PROCESSED }), res);

    await vi.waitFor(() => expect(abandoned).toHaveLength(2));
  });

  it("follows a redirect", async () => {
    const { res, recorded } = makeRes();

    await handler(
      makeReq("GET", { originalSrc: `${originOf(site)}/to?/size/7`, currentSrc: PROCESSED }),
      res
    );

    expect(recorded.body).toMatchObject({ original: { contentLength: 7 } });
  });
});

describe("/api/meta — private destinations", () => {
  it.each(["originalSrc", "currentSrc"])("refuses one in %s without a request", async (param) => {
    const { res, recorded } = makeRes();
    const query = { originalSrc: ORIGINAL, currentSrc: PROCESSED };

    await handler(makeReq("GET", { ...query, [param]: `${originOf(internal)}/size/1` }), res);

    expect(recorded.status).toBe(403);
    expect(received).toEqual([]);
  });

  it("refuses a hostname that resolves to one", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(internal).replace("127.0.0.1", "localhost")}/size/1`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: PROCESSED }), res);

    expect(recorded.status).toBe(403);
    expect(received).not.toContain("GET /size/1");
  });

  it("refuses a redirect to one", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(site)}/to?${originOf(internal)}/size/1`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: PROCESSED }), res);

    expect(recorded.status).toBe(403);
    expect(received).not.toContain("GET /size/1");
  });

  it("does not name the address in the answer", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(internal).replace("127.0.0.1", "localhost")}/size/1`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: PROCESSED }), res);

    expect(JSON.stringify(recorded.body)).not.toContain("127.0.0.1");
  });
});

/**
 * BUG-13 as reported claimed a missing content-length yields NaN. It does not:
 * Headers.get returns null when the header is absent, and Number(null) is 0.
 * The user-visible symptom is different and arguably worse — Compare treats 0
 * as falsy and sits on "loading..." forever.
 */
describe("/api/meta — missing or malformed content-length [BUG-13]", () => {
  it("reports 0, not NaN, when the header is absent", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(site)}/size/none`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: url }), res);

    const body = recorded.body as { original: { contentLength: number } };
    expect(body.original.contentLength).toBe(0);
    expect(Number.isNaN(body.original.contentLength)).toBe(false);
  });

  it("still answers 200 with an unusable payload rather than erroring", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(site)}/size/none`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: url }), res);

    expect(recorded.status).toBe(200);
  });
});

describe("/api/meta — non-GET methods [BUG-14]", () => {
  it("never responds to a POST", async () => {
    const { res, recorded } = makeRes();

    await handler(makeReq("POST", { originalSrc: ORIGINAL, currentSrc: PROCESSED }), res);

    // no status, no body, no end() — the request hangs until the client or
    // platform times it out
    expect(recorded.status).toBeUndefined();
    expect(recorded.ended).toBe(false);
  });

  it("never responds to a HEAD or DELETE either", async () => {
    for (const method of ["HEAD", "DELETE", "PUT", "PATCH"]) {
      const { res, recorded } = makeRes();
      await handler(makeReq(method, {}), res);
      expect(recorded.ended, `${method} should have responded`).toBe(false);
    }
  });
});

describe("bug ledger", () => {
  it.fails("BUG-14: a non-GET method should get a 405", async () => {
    const { res, recorded } = makeRes();

    await handler(makeReq("POST", {}), res);

    expect(recorded.status).toBe(405);
  });

  it.fails("BUG-13: an absent content-length should be reported as unknown", async () => {
    const { res, recorded } = makeRes();
    const url = `${originOf(site)}/size/none`;

    await handler(makeReq("GET", { originalSrc: url, currentSrc: url }), res);

    const body = recorded.body as { original: { contentLength: number | null } };
    expect(body.original.contentLength).toBeNull();
  });

  it("BUG-13b: a missing query param should be rejected, not fetched", async () => {
    const { res, recorded } = makeRes();

    await handler(makeReq("GET", {}), res);

    expect(recorded.status).toBe(400);
    expect(received).toEqual([]);
  });
});
