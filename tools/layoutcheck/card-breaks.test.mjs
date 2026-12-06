// The list of breaks of what a card is (tools/layoutcheck-card-breaks.mjs, beside this folder) is held to the judge's source: each break's string stands exactly
// once in judge.mjs, so the runner changes one place and no other, and each puts something else there. No break is run here
// and judge.mjs is not written: the runner does that when it is called. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BREAKS, FILE, HEADER, blobHash} from '../layoutcheck-card-breaks.mjs';

test('every break of what a card is names one place of judge.mjs, and changes it', () => {
  const judge = readFileSync(FILE, 'utf8'), names = new Set();
  assert.ok(BREAKS.length > 0);
  for (const [name, from, to] of BREAKS) {
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/, name); assert.equal(names.has(name), false, 'two breaks are named ' + name); names.add(name);
    assert.equal(judge.split(from).length - 1, 1, name + ': its string stands in judge.mjs this many times');
    assert.notEqual(from, to, name + ' changes nothing'); assert.notEqual(judge.replace(from, () => to), judge, name + ' changes nothing');
  }
});

test('the first run\'s names are all here, in its order', () => {
  // The names as the log of the first run kept them (5 December 2026, on the tree of fd0b944).
  const first = 'any-tag-is-a-link no-address-is-a-link empty-address-is-a-link controls-not-read controls-anywhere the-card-itself-a-control headings-not-read scrollers-not-read itself-scrolling-not-read opened-not-read opened-empty-not-read marked-inside-not-read condition-4-not-held two-names-pass first-name-wins no-name-is-a-card no-name-is-a-fault words-anywhere words-out-of-view-count words-not-ordered address-not-read address-as-written slug-not-put-in route-left-out address-ends-with a-card-with-faults-is-a-card old-record-is-a-fault no-config-passes missing-screen-throws-or-passes not-read-not-said faults-not-pushed waits-not-pushed cards-not-kept config-not-passed count-does-not-name-cards not-read-said-twice not-read-never-said-by-count brief-holds-no-cards'.split(' ');
  assert.deepEqual(BREAKS.map(b => b[0]), first);
});

test('the hash the runner holds judge.mjs to is git\'s own for a blob', () => {
  // `printf 'hello\n' | git hash-object --stdin` gives ce013625030ba8dba906f756967f9e9ca394464a; of no bytes, e69de29bb2d1d6434b8b29ae775ad8c2e48c5391.
  assert.equal(blobHash(Buffer.from('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a');
  assert.equal(blobHash(Buffer.alloc(0)), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});

test('the runner\'s header says the first run\'s strings were not kept, and the word UNKNOWN', () => {
  assert.match(HEADER, /the first run's strings were not kept/); assert.match(HEADER, /written again from the names/); assert.match(HEADER, /UNKNOWN/);
  assert.match(HEADER, /run only by name/);
});
