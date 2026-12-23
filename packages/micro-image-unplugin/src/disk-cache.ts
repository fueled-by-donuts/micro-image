import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export const sha256 = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

const entryPath = (directory: string, key: string) => join(directory, `${key}.json`);

/**
 * The value stored under `key`, or undefined when there is none to trust. An
 * entry holds a checksum of its own body, so a damaged one is a miss and the
 * next write replaces it.
 */
export async function readEntry<T>(directory: string, key: string): Promise<T | undefined> {
  try {
    const entry = await readFile(entryPath(directory, key), "utf8");
    const split = entry.indexOf("\n");
    const body = entry.slice(split + 1);
    return entry.slice(0, split) === sha256(body) ? (JSON.parse(body) as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Stores `value`, or does nothing if the directory cannot be written: a build
 * does not need its cache. The rename is atomic, so a build running at the same
 * time reads a whole entry or none.
 */
export async function writeEntry(directory: string, key: string, value: unknown): Promise<void> {
  const path = entryPath(directory, key);
  const temporary = `${path}.${randomUUID()}.tmp`;
  const body = JSON.stringify(value);
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temporary, `${sha256(body)}\n${body}`);
    await rename(temporary, path);
  } catch {
    await rm(temporary, { force: true }).catch(() => {});
  }
}
