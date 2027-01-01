import { describe, it, expect } from "vitest";
import { Pipe, urgencyOf } from "./pipe";

const PACKET = 1460;

/** Queues `packets` packets under `name` and logs each one it sends, then its end. */
function queue(pipe: Pipe, log: string[], name: string, urgency: number, packets: number) {
  return pipe.add({
    body: Buffer.alloc(packets * PACKET),
    urgency,
    write: () => log.push(name),
    end: () => log.push(`${name} end`),
  });
}

describe("Pipe", () => {
  it("sends the most urgent answer first, whenever it was queued", () => {
    const pipe = new Pipe();
    const log: string[] = [];
    queue(pipe, log, "script", 3, 2);
    pipe.send(PACKET);
    queue(pipe, log, "photo", 1, 2);
    pipe.send(3 * PACKET);

    expect(log).toEqual(["script", "photo", "photo", "photo end", "script", "script end"]);
    expect(pipe.idle).toBe(true);
  });

  it("gives answers of one urgency a packet each in turn", () => {
    const pipe = new Pipe();
    const log: string[] = [];
    queue(pipe, log, "a", 3, 2);
    queue(pipe, log, "b", 3, 2);
    pipe.send(4 * PACKET);

    expect(log).toEqual(["a", "b", "a", "a end", "b", "b end"]);
  });

  it("stops when the bytes run out and returns what the last packet overspent", () => {
    const pipe = new Pipe();
    const log: string[] = [];
    queue(pipe, log, "a", 3, 2);

    expect(pipe.send(100)).toBe(100 - PACKET);
    expect(log).toEqual(["a"]);
    expect(pipe.idle).toBe(false);
  });

  it("ends an empty answer without writing, and drops a cancelled one", () => {
    const pipe = new Pipe();
    const log: string[] = [];
    queue(pipe, log, "empty", 3, 0);
    queue(pipe, log, "cancelled", 3, 2)();
    pipe.send(5 * PACKET);

    expect(log).toEqual(["empty end"]);
  });
});

describe("urgencyOf", () => {
  it("reads the urgency from a priority header, and 3 when it names none", () => {
    expect(urgencyOf("u=1, i")).toBe(1);
    expect(urgencyOf("i, u=5")).toBe(5);
    expect(urgencyOf("i")).toBe(3);
    expect(urgencyOf(undefined)).toBe(3);
  });
});
