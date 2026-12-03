import {constants, closeSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync,
  readdirSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';

// For destructive negative tests only. A caller may point its root at a directory
// alias. Nothing underneath that boundary may be a symlink or special file.
// A gallery/outline enrollment may select independently aliased subject roots.
export function copyDetachedFixture(source, destination, enrolledNames) {
  const root = realpathSync(source);
  if (!lstatSync(root).isDirectory()) throw Error('Fixture root must be a directory');
  const target = join(realpathSync(dirname(resolve(destination))), basename(resolve(destination)));
  function outside(input) {
    const rel = relative(input, target);
    if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
      throw Error('Fixture destination must be outside its source');
  }
  outside(root);

  const plan = [];
  function inspect(file, name) {
    const stat = lstatSync(file, {bigint: true});
    if (!stat.isFile() && !stat.isDirectory()) throw Error('Nested link or special fixture entry: ' + name);
    plan.push({file, name, stat});
    if (stat.isDirectory()) for (const child of readdirSync(file)) inspect(join(file, child), join(name, child));
  }
  if (enrolledNames === undefined) {
    for (const name of readdirSync(root)) inspect(join(root, name), name);
  } else {
    if (!Array.isArray(enrolledNames) || !enrolledNames.length || new Set(enrolledNames).size !== enrolledNames.length)
      throw Error('Expected distinct enrolled directory names');
    for (const name of enrolledNames) {
      if (!name || name !== basename(name) || name === '.' || name === '..') throw Error('Invalid fixture entry name');
      const subject = realpathSync(join(root, name));
      if (!lstatSync(subject).isDirectory()) throw Error('Enrolled root must be a directory: ' + name);
      outside(subject);
      inspect(subject, name);
    }
  }
  // An existing destination (even a dangling symlink) must never be merged,
  // overwritten, or cleaned up. Only remove scratch paths this invocation created.
  mkdirSync(target, {mode: 0o700});
  try {
    for (const {file: src, name, stat} of plan) {
      const dst = join(target, name);
      if (realpathSync(src) !== src) throw Error('Fixture path changed: ' + name);
      if (stat.isDirectory()) { mkdirSync(dst, {mode: 0o700}); continue; }
      const fd = openSync(src, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        const now = fstatSync(fd, {bigint: true});
        if (!now.isFile() || now.dev !== stat.dev || now.ino !== stat.ino) throw Error('Fixture file changed: ' + name);
        // Never hard-link originals or inherit read-only modes. Every destination
        // is an exclusive new inode, including when two inputs share one inode.
        writeFileSync(dst, readFileSync(fd), {flag: 'wx', mode: 0o600});
      } finally { closeSync(fd); }
    }
    return target;
  } catch (error) {
    rmSync(target, {recursive: true, force: true});
    throw error;
  }
}
