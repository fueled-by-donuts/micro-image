import { execFileSync } from "child_process";
import { mkdtempSync, readFileSync, rmSync } from "fs";
import { Agent, request as httpRequest, type IncomingHttpHeaders } from "http";
import {
  createSecureServer,
  type Http2ServerRequest,
  type Http2ServerResponse,
  type OutgoingHttpHeaders,
} from "http2";
import { tmpdir } from "os";
import { join } from "path";
import { Pipe, urgencyOf } from "../src/bench/pipe";

/** What the connection to the front allows. */
export interface Throttle {
  /** ms before an answer starts. */
  latency: number;
  /** Bytes per second, shared by everything in flight. */
  downloadThroughput: number;
}

export interface Front {
  /** Applies to requests that arrive from now on. Null serves at full speed. */
  setThrottle(throttle: Throttle | null): void;
  close(): void;
}

/** HTTP/1.1 headers that HTTP/2 does not allow (RFC 9113 section 8.2.2). */
const hopByHop = new Set(["connection", "keep-alive", "transfer-encoding", "upgrade"]);

/**
 * Serves the page and every image server from one address over HTTP/2, and hands each
 * request to the server `targetOf` names.
 *
 * The slow connection is simulated here and not by Chromium's own throttling. That one
 * slows an answer down after the server has sent it, so the order the server chose, which
 * is what `fetchpriority` changes, would make no difference.
 */
export async function serveFront(
  port: number,
  host: string,
  targetOf: (path: string) => string
): Promise<Front> {
  const agent = new Agent({ keepAlive: true });
  const pipe = new Pipe();
  let throttle: Throttle | null = null;

  const answer = async (request: Http2ServerRequest, response: Http2ServerResponse) => {
    const arrived = performance.now();
    const limits = throttle;
    const closed = new AbortController();
    response.on("close", () => closed.abort());

    const { status, headers, body } = await fetchFrom(
      targetOf(request.url),
      request,
      agent,
      closed
    );
    if (limits) {
      const wait = Math.max(0, limits.latency - (performance.now() - arrived));
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    if (closed.signal.aborted) return;
    response.writeHead(status, headers);
    if (!limits) {
      response.end(body);
      return;
    }
    const drop = pipe.add({
      body,
      urgency: urgencyOf(request.headers.priority as string | undefined),
      write: (chunk) => response.write(chunk),
      end: () => response.end(),
    });
    closed.signal.addEventListener("abort", drop);
  };

  const server = createSecureServer(certificate(host), (request, response) => {
    answer(request, response).catch(() => response.stream?.destroy());
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolve);
  });

  let last = performance.now();
  let credit = 0;
  const clock = setInterval(() => {
    const now = performance.now();
    const elapsed = (now - last) / 1000;
    last = now;
    // an idle connection saves nothing up
    if (pipe.idle || !throttle) credit = 0;
    else credit = pipe.send(credit + elapsed * throttle.downloadThroughput);
  }, 1);

  return {
    setThrottle: (next) => {
      throttle = next;
    },
    close: () => {
      clearInterval(clock);
      agent.destroy();
      server.close();
    },
  };
}

/** The whole answer of an HTTP/1.1 server, so that only the front sets the pace. */
function fetchFrom(
  root: string,
  request: Http2ServerRequest,
  agent: Agent,
  closed: AbortController
): Promise<{ status: number; headers: OutgoingHttpHeaders; body: Buffer }> {
  const headers: IncomingHttpHeaders = { host: request.authority };
  for (const [name, value] of Object.entries(request.headers)) {
    if (!name.startsWith(":")) headers[name] = value;
  }
  return new Promise((resolve, reject) => {
    const upstream = httpRequest(
      new URL(request.url, root),
      { method: request.method, headers, agent, signal: closed.signal },
      (answer) => {
        const chunks: Buffer[] = [];
        answer.on("data", (chunk: Buffer) => chunks.push(chunk));
        answer.on("error", reject);
        answer.on("end", () => {
          const body = Buffer.concat(chunks);
          const kept = Object.entries(answer.headers).filter(([name]) => !hopByHop.has(name));
          resolve({
            status: answer.statusCode ?? 502,
            headers: { ...Object.fromEntries(kept), "content-length": body.length },
            body,
          });
        });
      }
    );
    upstream.on("error", reject);
    request.pipe(upstream);
  });
}

/** A throwaway certificate: browsers speak HTTP/2 only over TLS. */
function certificate(host: string): { key: Buffer; cert: Buffer } {
  const folder = mkdtempSync(join(tmpdir(), "micro-image-bench-"));
  const key = join(folder, "key.pem");
  const cert = join(folder, "cert.pem");
  try {
    execFileSync(
      "openssl",
      ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2"].concat([
        "-subj",
        `/CN=${host}`,
        "-keyout",
        key,
        "-out",
        cert,
      ]),
      { stdio: "pipe" }
    );
    return { key: readFileSync(key), cert: readFileSync(cert) };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
