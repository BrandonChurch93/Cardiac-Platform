// The pin and what a pass loads. The gate pins the judge by the files tracked under tools/layoutcheck that are not tests
// (git ls-tree -r <commit> -- tools/layoutcheck | grep -v '\.test\.mjs$' | sha256sum). A local file that a pass loads and
// the pin does not hold could change the judge under an unchanged pin. This test starts the judge's own command in a child
// process under a module hook, so the list of loaded files is the runtime's own and not a reading of import words, and
// fails when a local file on that list is not tracked under tools/layoutcheck or is a test.
//
// Lead's ruling (5 December 2026, 1:50 AM MT): "the test names tools/static-fingerprint.mjs as the one outsider and holds
// its blob id, so that a change to it fails until a hand re-pins. The pin's path list does not change now".
//
// Not seen by it: a file a pass reads as data (the config, the kit: those are the subject's), and a file imported by a
// computed name. An import() of a written name that the --help load does not reach is read from the loaded files' words
// and held to the same rule, one step deep.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test'); // runs under `npm test` (Vitest) and under `node --test`; no browser
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
// The one local file a pass loads from outside the pin, held by its blob id (git hash-object). A change to the file fails
// this test until a hand has read the change and written the new id here.
export const OUTSIDERS = {'tools/static-fingerprint.mjs': 'b65f14f499f3938d93c0d8cf83b0278decfdf2af'};

// loaded: paths relative to the repository's root, as the runtime loaded them. tracked: the paths git tracks under
// tools/layoutcheck. blobOf(path): the blob id of the file as it stands. Returns one sentence for each file that breaks the rule.
export function notUnderPin(loaded, tracked, outsiders, blobOf) {
  const out = [];
  for (const p of [...new Set(loaded)].sort()) {
    if (p.split('/').includes('node_modules')) continue; // an installed package: held by the lockfile, not by the pin
    if (p in outsiders) { const id = blobOf(p); if (id !== outsiders[p]) out.push(p + ' is the named outsider and its blob id is ' + id + ', not the ' + outsiders[p] + ' held here'); continue; }
    if (!p.startsWith('tools/layoutcheck/')) out.push(p + ' is loaded by a pass and lies outside tools/layoutcheck, so the pin does not hold it');
    else if (p.endsWith('.test.mjs')) out.push(p + ' is loaded by a pass and is a test file, which the pin leaves out');
    else if (!tracked.has(p)) out.push(p + ' is loaded by a pass and is not tracked by git, so the pin does not hold it');
  }
  return out;
}
// The written names of import() calls in a file's words: './x.mjs' and '../x.mjs' only (a bare name is an installed package).
export const importsByName = text => [...text.matchAll(/\bimport\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*\)/g)].map(m => m[2]);

const hook = 'export async function load(url, context, next) { if (url.startsWith("file:")) (await import("node:fs")).appendFileSync(process.env.LAYOUTCHECK_LOADED, url + "\\n"); return next(url, context); }';
const register = 'import {register} from "node:module"; register(' + JSON.stringify('data:text/javascript,' + encodeURIComponent(hook)) + ');';
// Every local file the runtime loads when it starts `entry` with `args`, relative to the root.
export function loadedBy(entry, args, cwd = root) {
  const list = join(mkdtempSync(join(tmpdir(), 'layout-pin-')), 'loaded.txt');
  const r = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(register), entry, ...args], {cwd, env: {...process.env, LAYOUTCHECK_LOADED: list}, encoding: 'utf8'});
  const files = existsSync(list) ? readFileSync(list, 'utf8').split('\n').filter(Boolean).map(u => relative(cwd, fileURLToPath(u)).split(sep).join('/')) : [];
  return {status: r.status, stderr: r.stderr, files};
}

test('the rule: a file outside the folder, a test file, an untracked file and a changed outsider each break it', () => {
  const tracked = new Set(['tools/layoutcheck/cli.mjs', 'tools/layoutcheck/judge.mjs']), out = {'tools/static-fingerprint.mjs': 'aaa'}, blob = () => 'aaa';
  assert.deepEqual(notUnderPin(['tools/layoutcheck/cli.mjs', 'tools/layoutcheck/judge.mjs', 'tools/static-fingerprint.mjs', 'node_modules/sharp/lib/index.js'], tracked, out, blob), []);
  assert.match(notUnderPin(['tools/other/x.mjs'], tracked, out, blob)[0], /outside tools\/layoutcheck/);
  assert.match(notUnderPin(['src/core/scene-readout.ts'], tracked, out, blob)[0], /outside tools\/layoutcheck/);
  assert.match(notUnderPin(['tools/layoutcheck/judge.test.mjs'], new Set([...tracked, 'tools/layoutcheck/judge.test.mjs']), out, blob)[0], /is a test file/);
  assert.match(notUnderPin(['tools/layoutcheck/new-reading.mjs'], tracked, out, blob)[0], /not tracked by git/);
  assert.match(notUnderPin(['tools/static-fingerprint.mjs'], tracked, out, () => 'bbb')[0], /blob id is bbb, not the aaa/);
  assert.match(notUnderPin(['tools/static-fingerprint.mjs'], tracked, {}, blob)[0], /outside tools\/layoutcheck/); // not named: no outsider is let in
  assert.deepEqual(importsByName('const a = await import("./a.mjs"); import(\'../b.mjs\'); import("sharp"); import(name)'), ['./a.mjs', '../b.mjs']);
});

test('the hook sees what a process really loads: a small entry that imports a file outside its folder and one by a later import()', () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-pin-case-'));
  execFileSync(process.execPath, ['-e', `const fs = require('fs'), p = require('path'), d = process.argv[1];
    fs.mkdirSync(p.join(d, 'tools/layoutcheck'), {recursive: true}); fs.mkdirSync(p.join(d, 'tools/other'), {recursive: true});
    fs.writeFileSync(p.join(d, 'tools/layoutcheck/cli.mjs'), "import './inside.mjs'; import '../other/outside.mjs'; if (process.argv[2] === '--late') await import('./late.test.mjs');");
    fs.writeFileSync(p.join(d, 'tools/layoutcheck/inside.mjs'), 'export const a = 1;'); fs.writeFileSync(p.join(d, 'tools/layoutcheck/late.test.mjs'), 'export const b = 1;');
    fs.writeFileSync(p.join(d, 'tools/other/outside.mjs'), 'export const c = 1;');`, dir]);
  const a = loadedBy('tools/layoutcheck/cli.mjs', [], dir);
  assert.equal(a.status, 0, a.stderr);
  assert.deepEqual(a.files.sort(), ['tools/layoutcheck/cli.mjs', 'tools/layoutcheck/inside.mjs', 'tools/other/outside.mjs']);
  const b = loadedBy('tools/layoutcheck/cli.mjs', ['--late'], dir);
  assert.ok(b.files.includes('tools/layoutcheck/late.test.mjs'), 'an import() that runs is seen');
  const tracked = new Set(['tools/layoutcheck/cli.mjs', 'tools/layoutcheck/inside.mjs', 'tools/layoutcheck/late.test.mjs']);
  assert.equal(notUnderPin(b.files, tracked, {}, () => '').length, 2); // the outside file and the test file
});

test('every local file the judge\'s command loads is under the pin, but for the one named outsider at its held blob id', () => {
  const run = loadedBy('tools/layoutcheck/cli.mjs', ['--help']);
  assert.equal(run.status, 0, run.stderr);
  assert.ok(run.files.includes('tools/layoutcheck/cli.mjs') && run.files.includes('tools/layoutcheck/judge.mjs') && run.files.includes('tools/layoutcheck/readings.mjs'), 'the hook saw the judge load: ' + run.files.length + ' files');
  const git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8'}).trim();
  const tracked = new Set(git('ls-files', '--', 'tools/layoutcheck').split('\n'));
  // One step deeper by the words: an import() of a written name in a loaded file, whether or not --help reached it.
  const named = run.files.filter(f => !f.split('/').includes('node_modules')).flatMap(f => importsByName(readFileSync(join(root, f), 'utf8')).map(n => relative(root, resolve(root, dirname(f), n)).split(sep).join('/')));
  const faults = notUnderPin([...run.files, ...named], tracked, OUTSIDERS, p => git('hash-object', '--', p));
  assert.deepEqual(faults, []);
  for (const p of Object.keys(OUTSIDERS)) assert.ok(run.files.includes(p), p + ' is named as an outsider and no pass loads it: take the name out');
});
