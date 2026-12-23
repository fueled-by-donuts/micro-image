import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLogStream } from "./log-stream";

let file: string;
let fd: number;

beforeEach(() => {
  vi.useFakeTimers();
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "micro-image-log-")), "log");
  fd = fs.openSync(file, "w");
});

afterEach(() => {
  vi.useRealTimers();
  fs.closeSync(fd);
  fs.rmSync(path.dirname(file), { recursive: true });
});

const written = () => fs.readFileSync(file, "utf8");

describe("createLogStream", () => {
  it("writes lines together, in order, shortly after the first", () => {
    const stream = createLogStream(fd);
    stream.write("a\n");
    stream.write("é\n");
    expect(written()).toBe("");

    vi.advanceTimersByTime(100);
    expect(written()).toBe("a\né\n");

    stream.write("c\n");
    vi.advanceTimersByTime(100);
    expect(written()).toBe("a\né\nc\n");
  });

  it("does not wait once a batch is full", () => {
    const line = "x".repeat(20_000);
    createLogStream(fd).write(line);

    expect(written()).toBe(line);
  });
});
