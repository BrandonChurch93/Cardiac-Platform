// Runs under `npm test` (Vitest) and under `node --test`. No browser. Makes no folder and no file.
// Lead's ruling (4 December 2026, 10:55 PM MT, point 4): one test that a pass refuses an output folder that already exists.
// A run never writes over or beside an earlier one, so no file of an earlier run can stand among this run's evidence.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newOutput} from './bind.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const words = 'output directory already exists; a run never writes over or beside an earlier one: ';
const refused = dir => e => e instanceof Error && e.message === words + dir;

test('a pass refuses an output folder that already exists, and names it', () => {
  for (const dir of [tmpdir(), here]) {
    assert.equal(existsSync(dir), true);
    const before = dir === here ? readdirSync(dir).join() : null; // the shared temp folder is other programs' too
    assert.throws(() => newOutput(dir), refused(dir));
    if (before !== null) assert.equal(readdirSync(dir).join(), before, 'the refusal wrote nothing');
  }
});
test('the refusal does not depend on what the folder holds or on how its name is written', () => {
  assert.throws(() => newOutput(here + '/'), refused(here));
  assert.throws(() => newOutput(join(here, 'fixtures') + '/../'), refused(here));
  assert.throws(() => newOutput(join(here, 'fixtures')), refused(join(here, 'fixtures')));
});
test('the command makes its output folder before it starts the browser or reads a page', () => {
  const cli = readFileSync(join(here, 'cli.mjs'), 'utf8'), made = cli.indexOf('newOutput('), calls = cli.split('newOutput(').length - 1;
  assert.equal(calls, 1, 'one place makes the output folder');
  for (const later of ['await launch()', 'await serve(', 'selfTest =', 'writeFileSync(']) {
    const at = cli.indexOf(later); assert.ok(at > made, later + ' comes after the output folder is made');
  }
});
