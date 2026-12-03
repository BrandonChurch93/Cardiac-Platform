const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, symlinkSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {copyDetachedFixture} from './test-support/detached-fixture.mjs';

// Generated scratch data only. Do not look up any evidence environment variable.
function fixture(fn) {
  const tmp = mkdtempSync(join(tmpdir(), 'detached-fixture-regression-'));
  try { return fn(tmp); } finally { rmSync(tmp, {recursive: true, force: true}); }
}
const inode = p => { const {dev, ino} = lstatSync(p, {bigint: true}); return [dev, ino]; };
function makeSubject(parent, name) {
  const path = join(parent, name);
  mkdirSync(join(path, 'nested', 'empty'), {recursive: true});
  writeFileSync(join(path, 'nested', 'leaf'), 'untouched:' + name);
  return path;
}
function proveDetached(original, copy, name) {
  const f = join(original, 'nested', 'leaf'), scratch = join(copy, 'nested', 'leaf');
  const before = inode(f), scratchId = inode(scratch);
  assert.notDeepEqual(inode(original), inode(copy));assert(!lstatSync(copy).isSymbolicLink());
  assert.notDeepEqual(before, scratchId);assert.equal(lstatSync(scratch).nlink, 1);
  assert.deepEqual(readdirSync(join(copy, 'nested', 'empty')), []);
  writeFileSync(scratch, 'negative edit');assert.equal(readFileSync(f, 'utf8'), 'untouched:' + name);
  unlinkSync(scratch);assert.deepEqual(inode(f), before);assert.equal(readFileSync(f, 'utf8'), 'untouched:' + name);
  // A test may now deliberately create and remove a scratch symlink.
  symlinkSync(f, scratch);unlinkSync(scratch);assert.deepEqual(inode(f), before);
}
test('root alias: scratch overwrite/unlink never changes original inode or bytes', () => fixture(t => {
  const original = makeSubject(t, 'original'), alias = join(t, 'alias');
  symlinkSync(original, alias);const copy = copyDetachedFixture(alias, join(t, 'copy'));
  proveDetached(original, copy, 'original');assert(lstatSync(alias).isSymbolicLink());
}));
test('managed aliases: each named enrollment resolves independently to a detached tree', () => fixture(t => {
  const roots = join(t, 'managed');mkdirSync(roots);const alias = join(t, 'selected');symlinkSync(roots, alias);
  const names = ['standard','disabled','harness'];
  for (const k of names) symlinkSync(makeSubject(t, k), join(roots, k));
  const detached = copyDetachedFixture(alias, join(t, 'copy'), names);
  for (const k of names) { proveDetached(join(t, k), join(detached, k), k);assert(lstatSync(join(roots, k)).isSymbolicLink()); }
}));
test('reject nested file, directory and dangling links inside an enrolled subject before mutations', () => fixture(t => {
  const src = makeSubject(t, 'subject'), container = join(t, 'managed'), dst = join(t, 'copy');mkdirSync(container);
  symlinkSync(src, join(container, 'subject'));
  for (const endpoint of [src, join(src, 'nested/leaf'), join(t, 'not-there')]) {
    const link = join(src, 'nested', 'link');symlinkSync(endpoint, link);
    assert.throws(() => copyDetachedFixture(container, dst, ['subject']), /Nested link or special/);
    assert.throws(() => copyDetachedFixture(src, dst), /Nested link or special/);
    assert(!existsSync(dst));unlinkSync(link);
  }
}));
test('special entries fail preflight without opening a blocking FIFO', {skip: process.platform === 'win32'}, () => fixture(t => {
  const src = makeSubject(t, 'subject'), dst = join(t, 'copy');
  execFileSync('mkfifo', [join(src, 'nested', 'pipe')]);
  assert.throws(() => copyDetachedFixture(src, dst), /Nested link or special/);assert(!existsSync(dst));
}));
test('missing root, broken enrollment and non-directory enrollment never produce a fixture', () => fixture(t => {
  const dst = join(t, 'copy'), missing = join(t, 'not-there'), container = join(t, 'managed');mkdirSync(container);
  assert.throws(() => copyDetachedFixture(missing, dst), /ENOENT/);
  symlinkSync(missing, join(container, 'later'));symlinkSync(makeSubject(t, 'good'), join(container, 'first'));
  assert.throws(() => copyDetachedFixture(container, dst, ['first','later']), /ENOENT/);
  writeFileSync(join(container, 'file'), 'not a directory');
  assert.throws(() => copyDetachedFixture(container, dst, ['file']), /must be a directory/);assert(!existsSync(dst));
}));
test('existing destination and destination inside source stay untouched; source hardlinks become independent files', () => fixture(t => {
  const src = makeSubject(t, 'source'), f = join(src, 'nested/leaf'), dst = join(t, 'copy');
  linkSync(f, join(src, 'second'));assert.throws(() => copyDetachedFixture(src, join(src, 'inside')), /outside its source/);
  symlinkSync(src, dst);assert.throws(() => copyDetachedFixture(src, dst), /EEXIST/);assert(lstatSync(dst).isSymbolicLink());unlinkSync(dst);
  copyDetachedFixture(src, dst);assert.notDeepEqual(inode(join(dst,'nested/leaf')), inode(join(dst,'second')));
  proveDetached(src, dst, 'source');assert.equal(readFileSync(join(dst,'second'),'utf8'), 'untouched:source');
}));
