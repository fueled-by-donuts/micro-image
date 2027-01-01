import { hash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { type CacheRecord, isIdOf } from "./cache";

export interface DiskCacheOptions {
  dir: string;
  maxBytes: number;
}

/**
 * Entries expire after the 30 days `Cache-Control` promises clients. The memory
 * cache empties at every restart, which is when a source changed in place gets
 * picked up; a disk that outlives restarts needs its own limit.
 */
export const DISK_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const extension = ".img";
const temporaryExtension = ".tmp";

/** A temporary file this old was left by a process that died while writing it. */
const abandonedAfterMs = 10 * 60 * 1000;

interface Header {
  id: string;
  version: string;
  contentType: string;
  /** SHA-1 of the body, so a damaged file reads as a miss. */
  sha1: string;
}

/** The id in an entry's header, without reading its body. Undefined for anything unreadable. */
async function readId(file: string): Promise<string | undefined> {
  try {
    await using handle = await fs.open(file);
    const length = Buffer.alloc(4);
    await handle.read(length, 0, 4, 0);
    const size = length.readUInt32BE(0);
    if (size > (await handle.stat()).size) {
      return undefined;
    }
    const header = Buffer.alloc(size);
    await handle.read(header, 0, size, 4);
    return (JSON.parse(header.toString("utf8")) as Header).id;
  } catch {
    return undefined;
  }
}

/**
 * Responses on disk, so a restart or an eviction from memory costs a file read
 * instead of a download, a decode and an encode.
 *
 * One file per id: a 4-byte header length, a JSON header, the body. Files are
 * written under a temporary name and renamed, so a reader never sees half of
 * one, and two processes can share a directory. Each counts only what it found at
 * boot and wrote itself, so together they can hold `maxBytes` each. Every failure
 * is a miss: a full or read-only disk slows the proxy down and never fails a request.
 */
export function createDiskCache({
  dir,
  maxBytes,
  version,
}: DiskCacheOptions & { version: string }) {
  /** File name to size, least recently used first. */
  const files = new Map<string, number>();
  let heldBytes = 0;

  const forget = (name: string) => {
    heldBytes -= files.get(name) ?? 0;
    files.delete(name);
  };

  const remove = async (name: string) => {
    forget(name);
    await fs.rm(path.join(dir, name), { force: true }).catch(() => {});
  };

  const remember = async (name: string, size: number) => {
    forget(name);
    files.set(name, size);
    heldBytes += size;

    while (heldBytes > maxBytes) {
      const oldest = files.keys().next();
      if (oldest.done) {
        break;
      }
      await remove(oldest.value);
    }
  };

  /** Counts what an earlier process left, oldest first, without delaying the boot. */
  const ready = (async () => {
    await fs.mkdir(dir, { recursive: true });
    const found: { name: string; size: number; writtenAt: number }[] = [];

    for (const name of await fs.readdir(dir)) {
      const temporary = name.endsWith(temporaryExtension);
      if (!temporary && !name.endsWith(extension)) {
        continue;
      }
      const stat = await fs.stat(path.join(dir, name)).catch(() => undefined);
      if (temporary) {
        if (stat && Date.now() - stat.mtimeMs > abandonedAfterMs) {
          await remove(name);
        }
      } else if (stat) {
        found.push({ name, size: stat.size, writtenAt: stat.mtimeMs });
      }
    }

    found.sort((left, right) => left.writtenAt - right.writtenAt);
    for (const { name, size } of found) {
      await remember(name, size);
    }
  })().catch(() => {});

  const nameFor = (id: string) => hash("sha256", `${version}\n${id}`) + extension;

  /** Writes in flight, so tests and a clean shutdown can wait for them. */
  const writes = new Set<Promise<void>>();

  return {
    async get(id: string): Promise<CacheRecord | undefined> {
      const name = nameFor(id);
      let stat;
      let bytes;

      try {
        const file = await fs.open(path.join(dir, name));

        try {
          stat = await file.stat();
          bytes = await file.readFile();
        } finally {
          await file.close();
        }
      } catch {
        // Absent, or unreadable for now: out of file descriptors, say. The entry stays.
        return undefined;
      }

      try {
        const bodyAt = 4 + bytes.readUInt32BE(0);
        const header = JSON.parse(bytes.toString("utf8", 4, bodyAt)) as Header;
        // its own allocation, so the memory cache's byte count stays exact
        const buffer = Buffer.from(bytes.subarray(bodyAt));

        if (
          Date.now() - stat.mtimeMs > DISK_MAX_AGE_MS ||
          header.id !== id ||
          header.version !== version ||
          header.sha1 !== hash("sha1", buffer)
        ) {
          await remove(name);
          return undefined;
        }

        // a read counts as a use
        const size = files.get(name);
        if (size !== undefined) {
          files.delete(name);
          files.set(name, size);
        }

        return { contentType: header.contentType, buffer };
      } catch {
        // not an entry this can parse
        await remove(name);
        return undefined;
      }
    },

    /** Returns at once; the response does not wait for the disk. */
    set(id: string, record: CacheRecord): void {
      const header = Buffer.from(
        JSON.stringify({
          id,
          version,
          contentType: record.contentType,
          sha1: hash("sha1", record.buffer),
        } satisfies Header)
      );
      const size = 4 + header.byteLength + record.buffer.byteLength;

      if (size > maxBytes) {
        return;
      }

      const length = Buffer.alloc(4);
      length.writeUInt32BE(header.byteLength);

      const write = (async () => {
        await ready;
        const name = nameFor(id);
        const temporary = path.join(dir, `${name}.${randomUUID()}${temporaryExtension}`);

        try {
          await fs.writeFile(temporary, [length, header, record.buffer]);
          await fs.rename(temporary, path.join(dir, name));
          await remember(name, size);
        } catch {
          await fs.rm(temporary, { force: true }).catch(() => {});
        }
      })();

      writes.add(write);
      void write.finally(() => writes.delete(write));
    },

    /**
     * Removes every response made from one image. A file is named by a hash, so this reads
     * the header of each one.
     */
    async forgetImage(url: string): Promise<void> {
      await this.settled();
      const matches = isIdOf(url);

      for (const name of await fs.readdir(dir).catch(() => [])) {
        if (name.endsWith(extension) && matches((await readId(path.join(dir, name))) ?? "")) {
          await remove(name);
        }
      }
    },

    /** Resolves once the directory is counted and every write so far has landed. */
    async settled(): Promise<void> {
      await ready;
      await Promise.all(writes);
    },

    heldBytes: () => heldBytes,
  };
}
