// The guard on the scene's readout version (lead, 5 December 2026, 3:48 and 4:09 AM MT): the judge stops with "cannot judge" on a
// readout version it has not read the keys of. Runs under `npm test` (Vitest) and under `node --test`. No browser here; the
// page that says version 2 is judged in a real browser by live.test.mjs and at the start of every pass.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {READOUT_VERSIONS, readoutSaid, readoutRefusal} from './readout.mjs';
import {fixtures} from './fixtures/index.mjs';
import {fixtureRow} from './listing.mjs';

const visit = versions => ({load: {readoutVersions: versions}});
const record = (plain, held, reduced) => ({...visit(plain), still: visit(held), reduced: visit(reduced)});

test('the judge knows version 1 of the readout and no other', () => { assert.deepEqual(READOUT_VERSIONS, [1]); });

test('what a visit records of the readout: no readout, the version, or that it gave none', () => {
  assert.deepEqual(readoutSaid([]), {readout: 'not asked', readoutVersions: []});
  assert.deepEqual(readoutSaid([null, null]), {readout: 'no readout', readoutVersions: []});
  assert.deepEqual(readoutSaid([{version: 1}, {version: 1}]), {readout: 'version 1', readoutVersions: [1]});
  assert.deepEqual(readoutSaid([{version: 1}, null, {version: 2}]), {readout: 'version 1, version 2', readoutVersions: [1, 2]});
  assert.deepEqual(readoutSaid([{frame: {}}]), {readout: 'no version', readoutVersions: [null]});
  assert.deepEqual(readoutSaid([{version: '1'}]), {readout: 'version "1"', readoutVersions: ['1']});
  // A readout that threw gave no version; the clauses that read it say so themselves.
  assert.deepEqual(readoutSaid([{error: 'Error: x'}]), {readout: 'the readout threw', readoutVersions: []});
  assert.deepEqual(readoutSaid([{error: 'Error: x'}, {version: 1}]), {readout: 'version 1', readoutVersions: [1]});
});

test('a page with no readout is not refused, and a readout of version 1 is not refused', () => {
  assert.equal(readoutRefusal(record([], [], []), 'IN-1/wide'), null);
  assert.equal(readoutRefusal(record([1], [1], [1]), 'IN-1/wide'), null);
  assert.equal(readoutRefusal({load: {}, still: {load: {}}, reduced: {load: {}}}, 'IN-1/wide'), null); // a visit that never came to ask
});

test('a readout version the judge does not know is refused, in any one of the visits, with the view and the version', () => {
  assert.equal(readoutRefusal(record([2], [2], [2]), 'IN-1/wide'), "cannot judge: the scene's readout on IN-1/wide says version 2; this judge knows 1");
  assert.equal(readoutRefusal(record([1], [1, 2], [1]), 'FI-4/phone'), "cannot judge: the scene's readout on FI-4/phone says version 2; this judge knows 1");
  assert.equal(readoutRefusal(record([], [], [3]), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version 3; this judge knows 1");
  assert.equal(readoutRefusal(record([null], [], []), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says no version; this judge knows 1");
  assert.equal(readoutRefusal(record(['1'], [], []), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version \"1\"; this judge knows 1");
  assert.equal(readoutRefusal({...record([1], [1], [1]), readings: {open: visit([2])}}, 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version 2; this judge knows 1");
});

test('one fixture page says version 2 and must be refused; the page builds its readout with that number', () => {
  const refusing = fixtures.filter(f => f.refuses);
  assert.deepEqual(refusing.map(f => [f.name, f.path, f.expect, f.refuses]), [['readout-version-2-wide', '/page.html?case=readout-version-2', {}, 'says version 2; this judge knows 1']]);
  const page = readFileSync(new URL('./fixtures/page.html', import.meta.url), 'utf8');
  assert.ok(page.includes("version: q === 'readout-version-2' ? 2 : 1"), 'the page gives version 2 on that case and 1 on every other');
  assert.equal(fixtureRow(refusing[0], {files: []}, []).refuses, 'says version 2; this judge knows 1');
});

test('the command line asks the guard on its own pages and on every view of the product', () => {
  const cli = readFileSync(new URL('./cli.mjs', import.meta.url), 'utf8');
  assert.equal(cli.split('readoutRefusal(').length - 1, 2, 'once in the self-test, once in the pass');
});
