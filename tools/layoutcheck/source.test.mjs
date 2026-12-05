// Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {root} from './bind.mjs';
import {readoutCallers} from './source.mjs';

const tree = files => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-source-'));
  for (const [name, text] of Object.entries(files)) { mkdirSync(join(dir, name, '..'), {recursive: true}); writeFileSync(join(dir, name), text); }
  return dir;
};
const readout = "export function buildReadout() { return {version: 1}; }\n";
const install = "import {buildReadout} from './scene-readout';\nhost.priorbeatReadout = () => buildReadout();\n";

test('nothing in the product source reads the scene readout', () => {
  const got = readoutCallers(root);
  assert.ok(got.filesRead > 0, 'no product source was read');
  assert.deepEqual(got.readers, [], 'the readout is read by product source');
  assert.deepEqual(got.strayImports, [], 'the readout module is imported by a file that does not install it');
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
