import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearCache } from "./cache";
import { createDiskCache, DISK_MAX_AGE_MS } from "./disk-cache";
import { buildServer } from "./server";
import { makeJpeg, startOrigin } from "./test-helpers";

const record = (bytes: number) => ({
  contentType: "image/webp",
  buffer: Buffer.alloc(bytes, 1),
});

let dir: string;

beforeEach(async () => {
  clearCache();
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "micro-image-disk-"));
});

afterEach(() => fs.rm(dir, { recursive: true, force: true }));

const open = (maxBytes = 1_000_000, version = "v1") => createDiskCache({ dir, maxBytes, version });

async function write(id: string, bytes = 100) {
  const cache = open();
  cache.set(id, record(bytes));
  await cache.settled();
}

const onlyFile = async () => {
  const names = await fs.readdir(dir);
  expect(names).toHaveLength(1);
  return path.join(dir, names[0]!);
};

describe("createDiskCache", () => {
  it("hands a later process what an earlier one wrote", async () => {
    await write("a");

    expect(await open().get("a")).toEqual(record(100));
    expect(await open().get("b")).toBeUndefined();
  });

  it("does not read an entry another pipeline version wrote", async () => {
    await write("a");

    expect(await open(1_000_000, "v2").get("a")).toBeUndefined();
  });

  it("reads a damaged file as a miss and removes it", async () => {
    await write("a");
    const file = await onlyFile();
    const bytes = await fs.readFile(file);
    bytes[bytes.length - 1]! ^= 0xff;
    await fs.writeFile(file, bytes);

    expect(await open().get("a")).toBeUndefined();
    expect(await fs.readdir(dir)).toEqual([]);
  });

  it("reads a truncated or empty file as a miss", async () => {
    for (const length of [0, 3, 20]) {
      await write("a");
      await fs.truncate(await onlyFile(), length);

      expect(await open().get("a")).toBeUndefined();
    }
  });

  it("expires an entry after the time clients may keep it", async () => {
    await write("a");
    const old = new Date(Date.now() - DISK_MAX_AGE_MS - 1_000);
    await fs.utimes(await onlyFile(), old, old);

    expect(await open().get("a")).toBeUndefined();
  });

  it("evicts the least recently used past its budget", async () => {
    const cache = open(1_300);
    for (const id of ["a", "b"]) {
      cache.set(id, record(400));
      await cache.settled();
    }
    await cache.get("a");
    cache.set("c", record(400));
    await cache.settled();

    expect(await cache.get("a")).toBeDefined();
    expect(await cache.get("b")).toBeUndefined();
    expect(await cache.get("c")).toBeDefined();
    expect(cache.heldBytes()).toBeLessThanOrEqual(1_300);
  });

  it("applies the budget to what it finds at boot", async () => {
    await write("a", 600);
    await write("b", 600);
    const cache = open(1_000);
    await cache.settled();

    expect(await fs.readdir(dir)).toHaveLength(1);
  });

  it("clears what a killed process was writing, and not what a live one is", async () => {
    await fs.writeFile(path.join(dir, "old.img.1.tmp"), "x");
    await fs.writeFile(path.join(dir, "new.img.2.tmp"), "x");
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    await fs.utimes(path.join(dir, "old.img.1.tmp"), hourAgo, hourAgo);
    await open().settled();

    expect(await fs.readdir(dir)).toEqual(["new.img.2.tmp"]);
  });

  it("keeps an entry it cannot read for now", async () => {
    await write("a");
    const file = await onlyFile();
    const cache = open();
    await cache.settled();
    // reading a directory fails on every platform and for every user, unlike chmod
    await fs.rename(file, `${file}.aside`);
    await fs.mkdir(file);
    expect(await cache.get("a")).toBeUndefined();
    await fs.rmdir(file);
    await fs.rename(`${file}.aside`, file);

    expect(await cache.get("a")).toEqual(record(100));
    expect(cache.heldBytes()).toBeGreaterThan(0);
  });

  it("forgets one image, including entries an earlier process wrote", async () => {
    const cat = "https://a.example/cat.jpg";
    for (const id of [`width-100|${cat}`, `|${cat}`, `meta:${cat}`, `|${cat}?v=2`]) {
      await write(id);
    }
    await fs.writeFile(path.join(dir, "broken.img"), "x");
    const cache = open();
    await cache.forgetImage(cat);

    expect(await cache.get(`width-100|${cat}`)).toBeUndefined();
    expect(await cache.get(`|${cat}`)).toBeUndefined();
    expect(await cache.get(`meta:${cat}`)).toBeUndefined();
    expect(await cache.get(`|${cat}?v=2`)).toEqual(record(100));
  });

  it("never throws when the directory cannot be used", async () => {
    const file = path.join(dir, "not-a-directory");
    await fs.writeFile(file, "");
    const cache = createDiskCache({ dir: file, maxBytes: 1_000, version: "v1" });
    cache.set("a", record(10));
    await cache.settled();
    await cache.forgetImage("a");

    expect(await cache.get("a")).toBeUndefined();
  });
});

describe("GET /cache with a disk cache", () => {
  it("answers after a restart without the origin", async () => {
    const origin = await startOrigin({
      "/cat.jpg": { body: await makeJpeg({ width: 400, height: 300 }), contentType: "image/jpeg" },
    });
    const request = async () => {
      const app = buildServer({
        logger: false,
        trustedOrigins: [origin.url],
        diskCache: { dir, maxBytes: 1_000_000 },
      });
      const image = encodeURIComponent(`${origin.url}/cat.jpg`);
      const res = await app.inject({
        method: "GET",
        url: `/cache?width=100&format=webp&image=${image}`,
      });
      await app.close();
      clearCache();
      return res;
    };

    try {
      const first = await request();
      const second = await request();

      expect(origin.totalHits()).toBe(1);
      expect(second.rawPayload.equals(first.rawPayload)).toBe(true);
      expect(second.headers["content-type"]).toBe("image/webp");
      expect(second.headers.etag).toBe(first.headers.etag);
    } finally {
      await origin.close();
    }
  });

  it("does not keep a failed transform on disk", async () => {
    const origin = await startOrigin({
      "/bad.jpg": { body: "not an image", contentType: "image/jpeg" },
    });
    const app = buildServer({
      logger: false,
      trustedOrigins: [origin.url],
      diskCache: { dir, maxBytes: 1_000_000 },
    });

    try {
      await app.inject({
        method: "GET",
        url: `/cache?width=100&image=${encodeURIComponent(`${origin.url}/bad.jpg`)}`,
      });
      await app.close();

      expect(await fs.readdir(dir)).toEqual([]);
    } finally {
      await origin.close();
    }
  });
});
