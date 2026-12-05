// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// Every file a pass writes is named in its audit with its bytes and SHA-256: the files of the judge's own fixture pages too,
// from all three visits of each (plain, still, reduced motion). Before this the fixtures' still and reduced files were written
// and counted but not listed.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {fixtureRow, listing, verdictOf} from './listing.mjs';

const file = name => ({name, bytes: 3, sha256: 'ab'.repeat(32)});
const record = {files: [file('fixture-ok-wide.census.json'), file('fixture-ok-wide.png')],
  still: {load: {address: 'http://127.0.0.1:1/page.html?case=ok&studyFrame=0'}, files: [file('fixture-ok-wide.still.census.json'), file('fixture-ok-wide.scroll.0.0.a.png')]},
  reduced: {load: {address: 'http://127.0.0.1:1/page.html?case=ok'}, files: [file('fixture-ok-wide.reduced.beat.json')]}};
const f = {name: 'ok-wide', size: 'wide', expect: {'application-runs': 'satisfied'}};

test('a fixture row lists the files of all three visits, each with bytes and SHA-256', () => {
  const row = fixtureRow(f, record, []);
  assert.deepEqual(Object.keys(row), ['fixture', 'size', 'expected', 'ok', 'wrong', 'files', 'still', 'reduced']);
  assert.equal(row.ok, true); assert.deepEqual(row.files, record.files);
  assert.deepEqual(row.still, {address: record.still.load.address, files: record.still.files});
  assert.deepEqual(row.reduced, {address: record.reduced.load.address, files: record.reduced.files});
  assert.equal(fixtureRow(f, record, [{clause: 'x'}]).ok, false);
});
test('a visit that was not made lists no files and says so', () => {
  const row = fixtureRow(f, {files: record.files, still: null, reduced: undefined}, []);
  assert.deepEqual(row.still, {address: null, files: [], notMade: true}); assert.deepEqual(row.reduced, {address: null, files: [], notMade: true});
});
test('the listing counts every file named in the audit and names any file in the folder that is not', () => {
  const tuple = {files: [file('IN-1-wide.png')], still: {files: [file('IN-1-wide.still.a1.png')]}, reduced: {files: [file('IN-1-wide.reduced.beat.json')]}};
  const report = {selfTest: [fixtureRow(f, record, [])], tuples: [tuple]};
  const all = ['fixture-ok-wide.census.json', 'fixture-ok-wide.png', 'fixture-ok-wide.still.census.json', 'fixture-ok-wide.scroll.0.0.a.png', 'fixture-ok-wide.reduced.beat.json', 'IN-1-wide.png', 'IN-1-wide.still.a1.png', 'IN-1-wide.reduced.beat.json'];
  assert.deepEqual(listing(report, all), {filesListed: 8, bytesListed: 24, inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []});
  assert.deepEqual(listing(report, [...all, 'stray.txt']).inTheFolderAndNotListed, ['stray.txt']);
  assert.deepEqual(listing(report, all.slice(1)).listedAndNotInTheFolder, ['fixture-ok-wide.census.json']);
  // The old rows, with the plain files only: the still and reduced files of the fixture are found unlisted.
  const old = {selfTest: [{fixture: 'ok-wide', files: record.files}], tuples: [tuple]};
  assert.deepEqual(listing(old, all).inTheFolderAndNotListed, ['fixture-ok-wide.reduced.beat.json', 'fixture-ok-wide.scroll.0.0.a.png', 'fixture-ok-wide.still.census.json']);
  const twice = {selfTest: [], tuples: [tuple, tuple]};
  assert.deepEqual(listing(twice, ['IN-1-wide.png', 'IN-1-wide.still.a1.png', 'IN-1-wide.reduced.beat.json']).listedTwice, ['IN-1-wide.png', 'IN-1-wide.reduced.beat.json', 'IN-1-wide.still.a1.png']);
});

// Lead (4 December 2026, 10:41 PM MT): "A mismatch between the folder and the list makes the pass INCOMPLETE, never a verdict. Any
// of the three kinds ... a verdict stands on its evidence, and there the evidence is not what the audit says it is."
const green = {partial: false, bound: true, loadFaults: 0, counts: {passed: 1672, failed: 0, unproven: 0, notApplicable: 0}};
const asListed = {filesListed: 8, bytesListed: 24, inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []};
// Lead (5 December 2026, 4:09 AM MT, Q1): "The pass must not exit 0 on it". A view whose reading was void makes the pass
// INCOMPLETE by itself, also where every clause of the view was not applicable and so no cell changed.
test('a pass with a void reading is INCOMPLETE whatever its cells say', () => {
  assert.deepEqual(verdictOf({...green, listed: asListed, voided: 0}), {complete: true, verdict: 'complete', asListed: true});
  assert.deepEqual(verdictOf({...green, listed: asListed, voided: 1}), {complete: false, verdict: 'INCOMPLETE', asListed: true});
});
test('a pass with every cell passed and its folder as listed is complete', () => {
  assert.deepEqual(verdictOf({...green, listed: asListed}), {complete: true, verdict: 'complete', asListed: true});
});
test('a file in the folder that the audit does not list makes the pass INCOMPLETE', () => {
  assert.deepEqual(verdictOf({...green, listed: {...asListed, inTheFolderAndNotListed: ['stray.txt']}}), {complete: false, verdict: 'INCOMPLETE', asListed: false});
});
test('a file the audit lists that is not in the folder makes the pass INCOMPLETE', () => {
  assert.deepEqual(verdictOf({...green, listed: {...asListed, listedAndNotInTheFolder: ['IN-1-wide.png']}}), {complete: false, verdict: 'INCOMPLETE', asListed: false});
});
test('a file the audit lists twice makes the pass INCOMPLETE', () => {
  assert.deepEqual(verdictOf({...green, listed: {...asListed, listedTwice: ['IN-1-wide.png']}}), {complete: false, verdict: 'INCOMPLETE', asListed: false});
});
test('no listing at all is not a listing that agrees; a partial run stays partial; the other rules stand', () => {
  assert.equal(verdictOf({...green}).verdict, 'INCOMPLETE'); assert.equal(verdictOf({...green, listed: {}}).verdict, 'INCOMPLETE');
  assert.deepEqual(verdictOf({...green, partial: true, listed: {...asListed, listedTwice: ['x']}}), {complete: false, verdict: 'PARTIAL RUN, NOT A VERDICT', asListed: false});
  assert.equal(verdictOf({...green, bound: false, listed: asListed}).verdict, 'INCOMPLETE'); assert.equal(verdictOf({...green, loadFaults: 1, listed: asListed}).verdict, 'INCOMPLETE');
  assert.equal(verdictOf({...green, counts: {...green.counts, unproven: 1}, listed: asListed}).verdict, 'INCOMPLETE'); assert.equal(verdictOf({...green, counts: {...green.counts, failed: 1}, listed: asListed}).verdict, 'INCOMPLETE');
});
