// `npm run deps`: what `npm ci` installs, copied from an earlier install when there is one.
//
// A new worktree starts without node_modules. The first install of a lockfile on this machine
// runs `npm ci` and keeps an untouched copy in a store outside the repository. Every later one
// clones that copy, which on APFS shares the disk blocks and takes one system call per
// node_modules folder. Anything that rules a clone out ends in a plain `npm ci`.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** How many lockfiles the store remembers. A copy costs disk once no worktree shares it. */
const KEEP = 4;
const DAY = 24 * 60 * 60 * 1000;

const root = path.resolve(import.meta.dirname, "..");
const home =
  process.env.MICRO_IMAGE_DEPS_STORE ?? path.join(os.homedir(), ".cache/micro-image/deps");

// clonefile(2) copies a whole folder in one call. Node only exposes the file-by-file form, and
// that one is no faster than installing.
const CLONE = `
import ctypes, os, sys
libc = ctypes.CDLL(None, use_errno=True)
for source, target in zip(sys.argv[1::2], sys.argv[2::2]):
    if libc.clonefile(os.fsencode(source), os.fsencode(target), 0) != 0:
        sys.exit(f"clonefile {source}: {os.strerror(ctypes.get_errno())}")
`;

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** The root and every workspace, relative to the root. */
const packages = [
  ".",
  ...readJson(path.join(root, "package.json"))
    .workspaces.flatMap((pattern) => fs.globSync(pattern, { cwd: root }))
    .filter((folder) => fs.existsSync(path.join(root, folder, "package.json")))
    .sort(),
];

const installed = () =>
  packages
    .map((folder) => path.join(folder, "node_modules"))
    .filter((folder) => fs.existsSync(path.join(root, folder)));

/**
 * Everything that decides what `npm ci` writes: the platform native packages are chosen for,
 * npm's settings, the lockfile, and the manifest fields `npm ci` checks the lockfile against. An
 * edited manifest misses the store, so `npm ci` still gets to refuse it.
 */
function storeKey() {
  const hash = createHash("sha256");
  hash.update(`${process.platform} ${process.arch} ${process.versions.modules}`);
  for (const file of ["package-lock.json", ".npmrc"]) {
    const full = path.join(root, file);
    hash.update(`\0${file}\0`);
    if (fs.existsSync(full)) hash.update(fs.readFileSync(full));
  }
  for (const folder of packages) {
    const { scripts: _scripts, ...manifest } = readJson(path.join(root, folder, "package.json"));
    hash.update(`\0${folder}\0${JSON.stringify(manifest)}`);
  }
  return hash.digest("hex").slice(0, 24);
}

/** `npm ci` runs these itself, and a clone does not. */
const runsScripts = packages.some((folder) => {
  const { scripts = {} } = readJson(path.join(root, folder, "package.json"));
  return ["preinstall", "install", "postinstall", "prepare"].some((name) => scripts[name]);
});

/**
 * A package the lockfile asks for on this machine and the install lacks. npm drops an optional
 * package it could not download and still succeeds, and leaves the dev packages out under
 * NODE_ENV=production. Kept, such an install would be copied into every later worktree.
 *
 * Of the optional packages only those that name this system count, the native builds. npm leaves
 * others out for reasons the lockfile does not show.
 */
function firstMissing() {
  const suits = (allowed = [], value) =>
    !allowed.includes(`!${value}`) &&
    (allowed.includes(value) || allowed.every((one) => one.startsWith("!")));
  const { packages: locked } = readJson(path.join(root, "package-lock.json"));
  return Object.keys(locked).find((at) => {
    const { optional, os: systems, cpu } = locked[at];
    if (optional && !(systems && suits(systems, process.platform) && suits(cpu, process.arch))) {
      return false;
    }
    return !fs.existsSync(path.join(root, at, "package.json"));
  });
}

/** Returns why the folders could not be cloned, or undefined when they were. */
function clone(pairs) {
  const { status, stderr, error } = spawnSync("python3", ["-c", CLONE, ...pairs.flat()], {
    encoding: "utf8",
  });
  return status === 0 ? undefined : stderr?.trim() || error?.message || "clonefile failed";
}

/** Moves a folder out of the way and leaves deleting it, the slow part, to another process. */
function discard(folder) {
  const trash = path.join(home, `trash-${process.pid}-${performance.now()}`);
  try {
    fs.renameSync(folder, trash);
  } catch {
    // the store is on another volume
    fs.rmSync(folder, { recursive: true, force: true });
    return;
  }
  spawn("rm", ["-rf", trash], { detached: true, stdio: "ignore" }).unref();
}

function restore(entry) {
  const list = path.join(entry, "folders.json");
  if (!fs.existsSync(list)) return "first install of this lockfile";
  // clonefile refuses a target that exists, and a folder this lockfile does not install must go
  for (const folder of installed()) discard(path.join(root, folder));
  const failed = clone(
    readJson(list).map((folder, index) => [
      path.join(entry, String(index)),
      path.join(root, folder),
    ])
  );
  // marks it as used, unless another run has just dropped it
  if (!failed && fs.existsSync(entry)) fs.utimesSync(entry, new Date(), new Date());
  return failed;
}

/**
 * The entry gets its final name only once it is whole, so a run that dies half way leaves nothing
 * that `restore` would use.
 */
function store(entry) {
  const missing = firstMissing();
  if (missing) return `npm left out ${missing}`;
  const draft = `${entry}.draft-${process.pid}`;
  fs.mkdirSync(draft, { recursive: true });
  const folders = installed();
  const failed = clone(
    folders.map((folder, index) => [path.join(root, folder), path.join(draft, String(index))])
  );
  if (failed) {
    discard(draft);
    return failed;
  }
  fs.writeFileSync(path.join(draft, "folders.json"), JSON.stringify(folders));
  // left from an entry whose clone failed, or stored by another worktree in the meantime
  if (fs.existsSync(entry)) discard(entry);
  try {
    fs.renameSync(draft, entry);
  } catch {
    // another worktree stored the same install since the line above
    discard(draft);
  }
}

/** Drops the entries used least recently, and drafts and trash whose process died. */
function prune() {
  if (!fs.existsSync(home)) return;
  const found = fs
    .readdirSync(home)
    .map((name) => ({
      name,
      // another run may have just deleted it
      used: fs.statSync(path.join(home, name), { throwIfNoEntry: false })?.mtimeMs ?? 0,
    }))
    .sort((a, b) => b.used - a.used);
  const entries = found.filter(({ name }) => /^[0-9a-f]{24}$/.test(name));
  const leftovers = found.filter(
    ({ name, used }) =>
      /^trash-|\.draft-/.test(name) && !name.includes(`-${process.pid}`) && Date.now() - used > DAY
  );
  for (const { name } of [...entries.slice(KEEP), ...leftovers]) discard(path.join(home, name));
}

const seconds = () => `${process.uptime().toFixed(1)} s`;
const barrier =
  process.platform !== "darwin"
    ? "cloning needs macOS"
    : runsScripts
      ? "a package.json here has an install script"
      : undefined;
const entry = path.join(home, storeKey());

const missed = barrier ?? restore(entry);
if (missed) {
  console.log(`${missed}: running npm ci`);
  const { status } = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], {
    cwd: root,
    stdio: "inherit",
  });
  if (status !== 0) process.exit(status ?? 1);
  if (!barrier) {
    const failed = store(entry);
    if (failed) console.warn(`not kept for the next worktree: ${failed}`);
    prune();
  }
  console.log(`node_modules installed in ${seconds()}`);
} else {
  console.log(`node_modules cloned from an earlier install in ${seconds()}`);
}
