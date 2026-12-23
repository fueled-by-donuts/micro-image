import fs from "node:fs";

/** Written out once this much is waiting, or this long after the first line. */
const batchBytes = 16 * 1024;
const batchMs = 100;

/**
 * Collects log lines and writes them together.
 *
 * Fastify logs two lines per request, and pino's default destination makes one
 * blocking `write()` for each. On a cache hit those two calls were the largest
 * cost after sending the body itself: 9 of about 45 us of CPU.
 *
 * Whatever is waiting is written when the process exits, so only a SIGKILL or a
 * native crash can lose the last 100 ms.
 */
export function createLogStream(fd = 1) {
  let waiting = "";
  let timer: NodeJS.Timeout | undefined;

  const flush = () => {
    clearTimeout(timer);
    timer = undefined;

    let bytes = Buffer.from(waiting);
    waiting = "";

    while (bytes.byteLength > 0) {
      try {
        bytes = bytes.subarray(fs.writeSync(fd, bytes));
      } catch (error) {
        // a full pipe is worth waiting for; a closed one is not
        if ((error as NodeJS.ErrnoException).code !== "EAGAIN") {
          return;
        }
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1);
      }
    }
  };

  process.on("exit", flush);

  return {
    write(line: string) {
      waiting += line;

      if (waiting.length >= batchBytes) {
        flush();
      } else {
        timer ??= setTimeout(flush, batchMs);
      }
    },
    flush,
  };
}
