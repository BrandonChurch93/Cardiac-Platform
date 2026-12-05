// Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve} from 'node:path';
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
// under src (a probe, a smoke) is exempt only if the same test proves that no product file imports it."
// The proof is made on the text of the tree, and it is the stricter reading wherever the text is unclear. A file found reading
// the readout is set aside only if no file that the build can take in names it. The files that can name it: every source file
// under src and public that is not a test, every .html at the root, the Vite config, and every tool that package.json's build
// script or the Vite config runs, with what those import. A file names another when, its comments apart, its text holds the
// other's name without the extension as a whole word (for an index file, the folder's name as well), or when it calls
// import.meta.glob and one of its quoted patterns matches the other's path. A reader named only by readers that are themselves
// set aside stays set aside. What this does not prove: a path put together while the build runs is not found.
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|astro|html)$/, TEST = /\.(test|spec)\.[a-z]+$/;
// Comments out, strings kept. A quote that is not closed on its line is not a string; where the text is unclear it is kept.
export function scan(text, html = false) {
  if (html) return {code: text.replace(/<!--[\s\S]*?-->/g, ' '), strings: [...text.matchAll(/(["'])([^"'\n]*)\1/g)].map(m => m[2])};
  let code = '', i = 0; const strings = [], n = text.length;
  while (i < n) {
    const c = text[i], d = text[i + 1];
    if (c === '/' && d === '/' && text[i - 1] !== ':' && text[i - 1] !== '\\') { while (i < n && text[i] !== '\n') i += 1; continue; }
    if (c === '/' && d === '*') { const end = text.indexOf('*/', i + 2); if (end < 0) { code += text.slice(i); break; } code += ' '; i = end + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, closed = false;
      for (; j < n; j += 1) { if (text[j] === '\\') { j += 1; continue; } if (text[j] === c) { closed = true; break; } if (text[j] === '\n' && c !== '`') break; }
      if (closed) { strings.push(text.slice(i + 1, j)); code += text.slice(i, j + 1); i = j + 1; continue; }
    }
    code += c; i += 1;
  }
  return {code, strings};
}
function globToRegExp(glob) {
  let r = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') { i += 1; if (glob[i + 1] === '/') { i += 1; r += '(?:.*/)?'; } else r += '.*'; }
    else if (c === '*') r += '[^/]*';
    else if (c === '?') r += '[^/]';
    else if (c === '{') r += '(?:';
    else if (c === '}') r += ')';
    else if (c === ',') r += '|';
    else r += /[.+^$()|[\]\\]/.test(c) ? '\\' + c : c;
  }
  return new RegExp('^(?:' + r + ')$');
}
const slashed = p => p.split('\\').join('/');
function buildNamers(dir) {
  const out = new Set();
  const walk = p => { let st; try { st = statSync(p); } catch { return; }
    if (st.isDirectory()) { for (const name of readdirSync(p).sort()) if (name !== 'node_modules') walk(join(p, name)); }
    else if (SOURCE.test(p) && !TEST.test(p)) out.add(p); };
  walk(join(dir, 'src')); walk(join(dir, 'public'));
  const queue = [];
  for (const name of readdirSync(dir).sort()) { if (/\.html$/.test(name)) out.add(join(dir, name)); if (/^vite\.config\.[a-z]+$/.test(name)) queue.push(join(dir, name)); }
  if (existsSync(join(dir, 'package.json'))) for (const m of String(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts?.build ?? '').matchAll(/\bnode\s+([^\s&|;]+)/g)) queue.push(join(dir, m[1]));
  const seen = new Set();
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file) || !statSync(file).isFile()) continue;
    seen.add(file); out.add(file);
    for (const q of scan(readFileSync(file, 'utf8')).strings) if (/^\.\.?\//.test(q)) for (const ext of ['', '.ts', '.mjs', '.js', '.cjs', '.tsx']) queue.push(resolve(dirname(file), q + ext));
  }
  return [...out].sort();
}
export function productReaders(dir, found) {
  const namers = buildNamers(dir).map(abs => ({file: slashed(relative(dir, abs)), abs, ...scan(readFileSync(abs, 'utf8'), /\.html$/.test(abs))}));
  const word = w => new RegExp('(^|[^A-Za-z0-9_-])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z0-9_-])');
  const names = (namer, target) => {
    if (namer.file === target) return null;
    const parts = target.split('/'), bare = parts[parts.length - 1].replace(/\.[a-z]+$/, '');
    for (const w of bare === 'index' && parts.length > 1 ? [bare, parts[parts.length - 2]] : [bare]) if (word(w).test(namer.code)) return 'holds the name ' + JSON.stringify(w);
    if (namer.code.includes('import.meta.glob')) for (const q of namer.strings) {
      if (!q.includes('*') || q.startsWith('!')) continue;
      const from = q.startsWith('/') ? q.slice(1) : slashed(relative(dir, resolve(dirname(namer.abs), q)));
      if (globToRegExp(from).test(target)) return 'takes it in by the pattern ' + JSON.stringify(q);
    }
    return null;
  };
  const why = new Map([...new Set([...found.readers, ...found.strayImports].map(x => x.file))].sort().map(file => [file, null]));
  for (let changed = true; changed;) {
    changed = false;
    for (const [target, reason] of why) {
      if (reason) continue;
      for (const namer of namers) {
        if (why.has(namer.file) && !why.get(namer.file)) continue;
        const how = names(namer, target);
        if (how) { why.set(target, namer.file + ' ' + how); changed = true; break; }
      }
    }
  }
  const product = x => why.get(x.file) !== null;
  return {namersRead: namers.length, setAside: [...why].filter(([, reason]) => !reason).map(([file]) => file), takenIn: [...why].filter(([, reason]) => reason).map(([file, reason]) => ({file, why: reason})),
    readers: found.readers.filter(product), strayImports: found.strayImports.filter(product)};
}

test('nothing in the product source reads the scene readout', () => {
  const found = readoutCallers(root), got = productReaders(root, found);
  assert.ok(found.filesRead > 0, 'no product source was read');
  assert.ok(got.namersRead > 0, 'no file that the build can take in was read');
  const aside = ' (set aside, named by no file the build can take in: ' + (got.setAside.join(', ') || 'none') + ')';
  assert.deepEqual(got.readers, [], 'the readout is read by product source' + aside);
  assert.deepEqual(got.strayImports, [], 'the readout module is imported by a file that does not install it' + aside);
});

test('a file that reads the readout is set aside only when no file the build can take in names it', () => {
  const base = {'src/core/scene-readout.ts': readout, 'src/core/visitor-runtime.ts': install, 'index.html': '<script type="module" src="/src/main.ts"></script>\n', 'src/main.ts': "import './core/visitor-runtime';\n"};
  const probe = "const r = await page.evaluate(() => document.querySelector('#priorbeat-heart').priorbeatReadout());\n";
  const run = files => { const dir = tree({...base, ...files}); return productReaders(dir, readoutCallers(dir)); };
  const only = {'src/app/verify-thing.mjs': probe};
  // A probe that nothing names is set aside, and is named as set aside.
  const alone = run(only);
  assert.deepEqual(alone.readers, []); assert.deepEqual(alone.setAside, ['src/app/verify-thing.mjs']);
  // No reader: nothing is set aside.
  const none = run({}); assert.deepEqual(none.readers, []); assert.deepEqual(none.setAside, []);
  // The same probe named by a file the build can take in: not set aside, and the test above would fail on it.
  for (const [name, text] of [
    ['src/app/panel.tsx', "import {x} from './verify-thing.mjs';\n"], ['src/app/panel.tsx', "import {x} from './verify-thing';\n"], ['src/app/panel.tsx', "import {x} from './verify-thing.js';\n"],
    ['src/app/panel.tsx', "const m = await import('../app/verify-thing.mjs');\n"], ['src/app/panel.tsx', "const m = await import(`./verify-thing.mjs`);\n"], ['src/app/panel.tsx', "export * from \"./verify-thing.mjs\"; // the probe\n"],
    ['src/app/panel.tsx', "const where = 'http://127.0.0.1/'; import('./verify-thing.mjs');\n"], ['src/app/panel.tsx', "const p = <p>don't</p>; import('./verify-thing.mjs');\n"],
    ['other.html', '<script type="module" src="/src/app/verify-thing.mjs"></script>\n'], ['public/boot.js', "import('/src/app/verify-thing.mjs');\n"],
    ['src/main.ts', "import './core/visitor-runtime';\nconst all = import.meta.glob('./app/*.mjs');\n"], ['src/main.ts', "import './core/visitor-runtime';\nconst all = import.meta.glob('/src/**/*.mjs', {eager: true});\n"],
    ['src/main.ts', "import './core/visitor-runtime';\nconst all = import.meta.glob(['./scenes/*.ts', './app/verify-*.{js,mjs}']);\n"],
    ['vite.config.ts', "export default {build: {rollupOptions: {input: ['index.html', 'src/app/verify-thing.mjs']}}};\n"]]) {
    const got = run({...only, [name]: text});
    assert.equal(got.readers.length, 1, name + ': ' + text); assert.equal(got.readers[0].file, 'src/app/verify-thing.mjs'); assert.deepEqual(got.setAside, [], name + ': ' + text); assert.equal(got.takenIn.length, 1);
  }
  // Named only in a comment, only by a test, or by a longer name: still set aside.
  for (const [name, text] of [['src/app/fit.ts', "// chosen: src/app/verify-thing.mjs reads the scene's readout\n/* see './verify-thing.mjs' */\nexport const a = 1; // './verify-thing.mjs'\n"],
    ['src/app/thing.test.ts', "import './verify-thing.mjs';\n"], ['src/app/panel.tsx', "import './verify-thing-else.mjs';\nimport './my-verify-thing.mjs';\n"], ['other.html', '<!-- <script src="/src/app/verify-thing.mjs"></script> -->\n'],
    ['src/main.ts', "import './core/visitor-runtime';\nconst all = import.meta.glob('./scenes/*.ts');\n"], ['src/main.ts', "import './core/visitor-runtime';\nconst all = import.meta.glob('./app/*.ts');\n"]]) {
    const got = run({...only, [name]: text});
    assert.deepEqual(got.setAside, ['src/app/verify-thing.mjs'], name + ': ' + text); assert.deepEqual(got.readers, []);
  }
  // An index file is named by its folder.
  const folder = {'src/probe/index.ts': "export const r = host.priorbeatReadout();\n"};
  assert.deepEqual(run(folder).setAside, ['src/probe/index.ts']);
  assert.deepEqual(run({...folder, 'src/app/panel.tsx': "import {r} from '../probe';\n"}).setAside, []);
  // Two probes, one importing the other, named by nothing else: both set aside. Name either from a product file and both are product.
  const pair = {'src/app/verify-thing.mjs': "import {helper} from './smoke-help.mjs';\n" + probe, 'src/app/smoke-help.mjs': "export const helper = h => h.priorbeatReadout();\n"};
  assert.deepEqual(run(pair).setAside, ['src/app/smoke-help.mjs', 'src/app/verify-thing.mjs']);
  const joined = run({...pair, 'src/app/panel.tsx': "import './verify-thing.mjs';\n"});
  assert.deepEqual(joined.setAside, []); assert.equal(joined.readers.length, 2);
  // A tool that the build script runs takes it in, directly or through what the tool imports: not set aside.
  const tool = run({...only, 'package.json': JSON.stringify({scripts: {build: 'node tools/make.mjs && vite build'}}), 'tools/make.mjs': "import './lib.mjs';\n", 'tools/lib.mjs': "export const entry = '../src/app/verify-thing.mjs';\n"});
  assert.deepEqual(tool.setAside, []); assert.equal(tool.readers.length, 1);
  // A tool that the build does not run does not count.
  assert.deepEqual(run({...only, 'package.json': JSON.stringify({scripts: {build: 'vite build', probe: 'node tools/make.mjs'}}), 'tools/make.mjs': "import '../src/app/verify-thing.mjs';\n"}).setAside, ['src/app/verify-thing.mjs']);
  // A product file that reads the readout is a fault: it is named by index.html, and so is never set aside.
  const product = run({'src/main.ts': "import './core/visitor-runtime';\nconst r = host.priorbeatReadout();\n"});
  assert.equal(product.readers.length, 1); assert.equal(product.readers[0].file, 'src/main.ts'); assert.deepEqual(product.setAside, []);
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
