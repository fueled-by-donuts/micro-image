import { readFileSync, statSync } from "node:fs";

/**
 * Paths of every libvips C++ library mapped into this process.
 *
 * `maps` is the text of `/proc/self/maps`: address, permissions, offset, device and
 * inode, then the path, which may contain spaces (proc_pid_maps(5)).
 */
export function mappedLibvips(maps: string): string[] {
  const paths = maps
    .split("\n")
    .map((line) => /^\S+ \S+ \S+ \S+ \S+\s+(\/.*)$/.exec(line)?.[1])
    .filter((path) => path !== undefined && /\/libvips-cpp[^/]*$/.test(path));

  return [...new Set(paths as string[])];
}

/**
 * Changes when the library behind `LIBVIPS_PATH` does. Another build reports the same
 * versions and encodes other bytes, so a disk cache cannot go by the versions.
 */
export function overrideIdentity(path: string | undefined): string {
  const file = path ? statSync(path, { throwIfNoEntry: false }) : undefined;

  return file ? `${path}:${file.size}:${file.mtimeMs}` : "";
}

/**
 * Checks that the libvips named by `LIBVIPS_PATH` is the one sharp is using.
 *
 * The start script turns `LIBVIPS_PATH` into `LD_PRELOAD`. The replacement carries the
 * same SONAME as the copy inside `@img/sharp-libvips-linux-x64`, so the dynamic linker
 * never opens that copy. It fails without an error: a bad path prints one line and is
 * ignored, and a library built for another sharp version has another SONAME and loads
 * next to the original. Either way the proxy would keep working at the old speed, so
 * boot fails instead.
 *
 * Call after sharp has been imported.
 */
export function assertLibvipsOverride(
  expected: string | undefined,
  readMaps: () => string = () => readFileSync("/proc/self/maps", "utf8")
): void {
  if (!expected) {
    return;
  }

  const mapped = mappedLibvips(readMaps());

  if (mapped.length !== 1 || mapped[0] !== expected) {
    throw new Error(
      `LIBVIPS_PATH is ${expected}, but sharp is running on ${mapped.join(" and ") || "no libvips-cpp library"}. ` +
        "Start with `npm start`, give an absolute path without symlinks, and build the library for the installed sharp version (apps/cache/libvips)."
    );
  }
}
