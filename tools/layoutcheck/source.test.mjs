// Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {dirname, join, relative, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {promisify} from 'node:util';
import {root} from './bind.mjs';
import {readoutCallers} from './source.mjs';

const tree = files => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-source-'));
  for (const [name, text] of Object.entries(files)) { mkdirSync(join(dir, name, '..'), {recursive: true}); writeFileSync(join(dir, name), text); }
  return dir;
};
const readout = "export function buildReadout() { return {version: 1}; }\n";
const install = "import {buildReadout} from './scene-readout';\nhost.priorbeatReadout = () => buildReadout();\n";

// Lead (4 December 2026, 9:11 PM MT): "product source" here means what the application's build takes in. "An instrument file
// under src (a probe, a smoke) is exempt only if the same test proves that no product file imports it." And at 9:19 PM MT: "if
// the bundler's own list of what the build takes in can be had inside a test in reasonable time, prefer it to a reading of
// import lines." It can: about four seconds on four cores. So the proof is the bundler's own list. The test runs the tree's own
// Vite build (its own config, production mode, as `vite build` does) in a child process with nothing written, and collects
// every module the bundler parses. A file is product source when it is in that list, or under public (which the build copies
// whole). A file found reading the readout is set aside only when it is in neither. If the build cannot be run, nothing is
// set aside and the test fails. What this does not cover: the other steps of the build script, which bundle nothing.
// configLoader 'runner': Vite reads the tree's own config without writing its bundled copy into node_modules/.vite-temp,
// so the build leaves the tree as it found it (lead, 4 December 2026, 9:36 PM MT).
const LISTER = `
const {build} = await import(process.argv[1]);
const ids = new Set();
await build({root: process.argv[2], configLoader: 'runner', logLevel: 'silent', build: {write: false}, plugins: [{name: 'layoutcheck-what-the-build-takes-in', moduleParsed(info) { ids.add(info.id); }}]});
process.stdout.write('\\n@@taken-in@@' + JSON.stringify([...ids]));
`;
const slashed = p => p.split('\\').join('/');
export async function buildTakesIn(dir) {
  const vite = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'dist/node/index.js');
  assert.ok(existsSync(vite), 'the bundler was not found at ' + vite);
  const at = realpathSync(dir), started = Date.now();
  const {stdout} = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', LISTER, pathToFileURL(vite).href, at], {cwd: at, env: {...process.env, NODE_ENV: 'production'}, maxBuffer: 64 * 1024 * 1024});
  const mark = stdout.lastIndexOf('@@taken-in@@'); assert.ok(mark >= 0, 'the build gave no list');
  const ids = JSON.parse(stdout.slice(mark + '@@taken-in@@'.length)), files = new Set();
  for (const id of ids) { const file = id.split('?')[0]; if (!file.startsWith('\0') && file.startsWith(at + sep) && !file.includes(sep + 'node_modules' + sep) && existsSync(file)) files.add(slashed(relative(at, file))); }
  const walk = p => { for (const name of existsSync(p) ? readdirSync(p).sort() : []) { const q = join(p, name); if (statSync(q).isDirectory()) walk(q); else files.add(slashed(relative(at, q))); } };
  walk(join(at, 'public'));
  return {files, modules: ids.length, seconds: (Date.now() - started) / 1000};
}
export function productReaders(found, takenIn) {
  const product = x => takenIn.has(x.file);
  return {setAside: [...new Set([...found.readers, ...found.strayImports].filter(x => !product(x)).map(x => x.file))].sort(), readers: found.readers.filter(product), strayImports: found.strayImports.filter(product)};
}

test('nothing in the product source reads the scene readout', {timeout: 180000}, async () => {
  const found = readoutCallers(root);
  assert.ok(found.filesRead > 0, 'no product source was read');
  const list = await buildTakesIn(root), got = productReaders(found, list.files);
  assert.ok(list.files.size > 0, 'the build took in no file of this tree');
  for (const x of found.installers) assert.ok(list.files.has(x.file), 'the file that installs the readout, ' + x.file + ', is not in the list of what the build takes in, so the list is not the application\'s');
  const aside = ' (set aside, not in the bundler\'s list of ' + list.files.size + ' files of this tree that the build takes in: ' + (got.setAside.join(', ') || 'none') + ')';
  assert.deepEqual(got.readers, [], 'the readout is read by product source' + aside);
  assert.deepEqual(got.strayImports, [], 'the readout module is imported by a file that does not install it' + aside);
});

test('a file that reads the readout is set aside only when the build does not take it in', {timeout: 180000}, async () => {
  const base = {'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'index.html': '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n', 'src/main.ts': "import './core/visitor-runtime';\n"};
  const probe = "export const read = page => page.evaluate(() => document.querySelector('#priorbeat-heart').priorbeatReadout());\n", only = {'src/app/verify-thing.mjs': probe};
  const run = async files => { const dir = tree({...base, ...files}), found = readoutCallers(dir), list = await buildTakesIn(dir); return {...productReaders(found, list.files), files: list.files}; };
  const cases = {
    // A probe that the build does not take in is set aside, and is named as set aside.
    alone: only,
    // No reader: nothing is set aside.
    none: {},
    // The same probe taken in by the build: imported, imported while running, taken by a pattern, or copied from public. Not set aside.
    imported: {...only, 'src/main.ts': "import './core/visitor-runtime';\nimport {read} from './app/verify-thing.mjs';\nconsole.log(read);\n"},
    whileRunning: {...only, 'src/main.ts': "import './core/visitor-runtime';\nimport('./app/verify-thing.mjs').then(m => console.log(m));\n"},
    pattern: {...only, 'src/main.ts': "import './core/visitor-runtime';\nconsole.log(import.meta.glob('./app/verify-*.mjs'));\n"},
    throughAnother: {...only, 'src/main.ts': "import './core/visitor-runtime';\nimport './app/panel';\n", 'src/app/panel.ts': "import {read} from './verify-thing.mjs';\nconsole.log(read);\n"},
    copied: {'public/verify-thing.mjs': probe},
    // Named by product source only in a comment or in words, and imported only by a test: the build does not take it in. Set aside.
    onlyNamed: {...only, 'src/main.ts': "import './core/visitor-runtime';\n// see ./app/verify-thing.mjs\nconsole.log('src/app/verify-thing.mjs reads the readout');\n", 'src/app/thing.test.ts': "import './verify-thing.mjs';\n"},
    // A file the build takes in that reads the readout is a fault.
    product: {'src/main.ts': "import './core/visitor-runtime';\nconsole.log(host.priorbeatReadout());\n"},
  };
  const got = Object.fromEntries(await Promise.all(Object.entries(cases).map(async ([name, files]) => [name, await run(files)])));
  for (const name of Object.keys(cases)) assert.ok(got[name].files.has('src/main.ts') && got[name].files.has('src/core/visitor-runtime.ts'), name + ': the list does not hold the page\'s own script');
  assert.deepEqual(got.alone.readers, []); assert.deepEqual(got.alone.setAside, ['src/app/verify-thing.mjs']);
  assert.deepEqual(got.none.readers, []); assert.deepEqual(got.none.setAside, []);
  for (const name of ['imported', 'whileRunning', 'pattern', 'throughAnother']) { assert.equal(got[name].readers.length, 1, name); assert.equal(got[name].readers[0].file, 'src/app/verify-thing.mjs', name); assert.deepEqual(got[name].setAside, [], name); }
  assert.equal(got.copied.readers.length, 1); assert.equal(got.copied.readers[0].file, 'public/verify-thing.mjs'); assert.deepEqual(got.copied.setAside, []);
  assert.deepEqual(got.onlyNamed.readers, []); assert.deepEqual(got.onlyNamed.setAside, ['src/app/verify-thing.mjs']);
  assert.equal(got.product.readers.length, 1); assert.equal(got.product.readers[0].file, 'src/main.ts'); assert.deepEqual(got.product.setAside, []);
});

test('the search finds a reader, an optional call, a bound call and a stray import, and passes a lone installer', () => {
  const clean = readoutCallers(tree({'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install}));
  assert.equal(clean.present, true); assert.equal(clean.installers.length, 1); assert.deepEqual(clean.readers, []); assert.deepEqual(clean.strayImports, []);
  for (const line of ["const r = host.priorbeatReadout();", "const r = host.priorbeatReadout?.();", "const f = host.priorbeatReadout.bind(host);", "label.textContent = String(document.getElementById('priorbeat-heart').priorbeatReadout().frame.index);"]) {
    const got = readoutCallers(tree({'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'src/app/labels.tsx': line + '\n'}));
    assert.equal(got.readers.length, 1, line); assert.equal(got.readers[0].file, 'src/app/labels.tsx');
  }
  const stray = readoutCallers(tree({'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'src/app/labels.tsx': "import {buildReadout} from '../core/scene-readout';\nexport const x = buildReadout();\n"}));
  assert.equal(stray.strayImports.length, 1); assert.equal(stray.strayImports[0].file, 'src/app/labels.tsx');
  const comment = readoutCallers(tree({'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'src/app/labels.tsx': "// priorbeatReadout() is for the judge\n * calls priorbeatReadout()\n"}));
  assert.deepEqual(comment.readers, []);
  const tests = readoutCallers(tree({'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'src/core/scene-readout.test.ts': "host.priorbeatReadout();\n"}));
  assert.deepEqual(tests.readers, []);
  assert.equal(readoutCallers(tree({'src/app/a.ts': 'export const a = 1;\n'})).present, false);
});

// Lead (4 December 2026, 9:31 PM MT): "A line that removes the readout does not read it." Reflect.deleteProperty(x, 'priorbeatReadout')
// is a removal. "The near misses stand beside it": Reflect.get, Reflect.has, Reflect.getOwnPropertyDescriptor and Reflect.ownKeys of that
// name stay readers; a Reflect.deleteProperty of another name is nothing.
test('a line that removes the readout by Reflect.deleteProperty is no reader; the near misses stay readers', () => {
  const home = 'src/core/visitor-runtime.ts';
  const run = (line, file = home) => readoutCallers(tree({'src/core/scene-readout.ts': readout, [home]: install + (file === home ? line + '\n' : ''), ...(file === home ? {} : {[file]: line + '\n'})}));
  // The product's own line (src/core/visitor-runtime.ts line 243 at bfc082a), and other ways of writing the same call. In either file: it reads nothing.
  for (const line of ["cleanup.push(()=>{Reflect.deleteProperty(host,'priorbeatReadout');});", 'Reflect.deleteProperty(host, "priorbeatReadout");', "Reflect.deleteProperty( this.host , 'priorbeatReadout' )", "ok = Reflect.deleteProperty(a.b.c,'priorbeatReadout') // priorbeatReadout() gone"]) {
    for (const file of [home, 'src/app/labels.tsx']) {
      const got = run(line, file);
      assert.deepEqual(got.readers, [], file + ': ' + line); assert.deepEqual(got.strayImports, [], line);
      assert.equal(got.installers.length, 1, 'a removal is not an installer: ' + line); assert.equal(got.installers[0].file, home);
      assert.deepEqual(got.removers.map(x => x.file), [file], line);
    }
  }
  // Reading by another road is still reading, and a removal on the same line does not hide it.
  for (const line of ["const f = Reflect.get(host,'priorbeatReadout');", "if (Reflect.has(host,'priorbeatReadout')) start();", "const d = Reflect.getOwnPropertyDescriptor(host,'priorbeatReadout');", "const there = Reflect.ownKeys(host).includes('priorbeatReadout');",
    "Reflect.deleteProperty(host,'priorbeatReadout'); host.priorbeatReadout();", "Reflect.deleteProperty(host,'priorbeatReadout'); const f = Reflect.get(host,'priorbeatReadout');", "Reflect.deleteProperty(host,'priorbeatReadout') || host.priorbeatReadout;",
    "Reflect.deleteProperty(Reflect.get(host,'priorbeatReadout'),'x');", "Reflect.deleteProperty(host.priorbeatReadout(),'x');", "Reflect.apply(Reflect.deleteProperty, null, [host, 'priorbeatReadout']);",
    "Reflect.deleteProperty(host,'priorbeatReadout' + suffix);", "Reflect.deleteProperty(host,`priorbeatReadout`);", "Reflect.deleteProperty(host,'priorbeatReadout', extra);", "Reflect.deleteProperty(pick('priorbeatReadout'),'priorbeatReadout');",
    "notReflect.deleteProperty(host,'priorbeatReadout');", "mine.Reflect.deleteProperty(host,'priorbeatReadout');", "Reflect.deleteProperties(host,'priorbeatReadout');", "Reflect.deleteProperty(host,'x'); host.priorbeatReadout();"]) {
    for (const file of [home, 'src/app/labels.tsx']) {
      const got = run(line, file);
      assert.equal(got.readers.length, 1, file + ': ' + line); assert.equal(got.readers[0].file, file, line); assert.equal(got.installers.length, 1, line);
    }
  }
  // The same call with another name is nothing: no reader, no remover, and no installer but the one.
  for (const line of ["Reflect.deleteProperty(host,'somethingElse');", "Reflect.deleteProperty(host,'priorbeatReadoutOld');", "Reflect.deleteProperty(host,'priorbeat');", "Reflect.deleteProperty(host,'xpriorbeatReadout');"]) {
    const got = run(line, 'src/app/labels.tsx');
    assert.deepEqual(got.readers, [], line); assert.deepEqual(got.removers, [], line); assert.equal(got.installers.length, 1, line);
  }
  // A removal does not make a file one that may import the readout's module.
  const stray = run("import {buildReadout} from '../core/scene-readout';\nReflect.deleteProperty(host,'priorbeatReadout');", 'src/app/labels.tsx');
  assert.equal(stray.strayImports.length, 1); assert.equal(stray.strayImports[0].file, 'src/app/labels.tsx'); assert.equal(stray.removers.length, 1); assert.deepEqual(stray.readers, []);
  // The keyword form is read as it was before this change: a write, listed with the installers.
  const keyword = run('delete host.priorbeatReadout;');
  assert.deepEqual(keyword.readers, []); assert.equal(keyword.installers.length, 2); assert.deepEqual(keyword.removers, []);
});
