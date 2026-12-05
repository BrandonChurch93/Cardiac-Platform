// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// The case rule, and the word "provisional" (lead, 4 December 2026, 8:18 PM MT: the thresholds 3 and 4 and READOUT_PX = 2 are
// accepted as provisional; "Any failure that rests on them prints the word provisional.").
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {caseFaults, caseSentence, readoutSays, CASE_RULE, READOUT_PX} from './judge.mjs';

const config = '{"words": ["VT", "Atlas section"]}';
test('the two numbers of the every-word rule are the accepted ones', () => { assert.deepEqual(CASE_RULE, {words: 3, letters: 4}); assert.equal(READOUT_PX, 2); });
test('a word in capitals fails unless the config writes it so; that rule has no provisional number', () => {
  assert.deepEqual(caseFaults('Rate in VT', config), []);
  const f = caseFaults('SYNTHETIC data', config);
  assert.deepEqual(f, ['SYNTHETIC']); assert.ok(!f.join(' ').includes('provisional'));
});
test('every word capitalised fails by the numbers 3 and 4, and says they are provisional', () => {
  const f = caseFaults('Every Single Word Capitalised Here', config);
  assert.equal(f.length, 1); assert.match(f[0], /^every word capitalised \(provisional: counted from 3 words of 4 letters or more\): Every Single Word/);
  assert.deepEqual(caseFaults('Twin Review', config), []);            // two long words: under the first number
  assert.deepEqual(caseFaults('Keep The Old One Now', config), []);    // one long word: the second number
  assert.deepEqual(caseFaults('Keep proposed Outline Display', config), []); // one long word in lower case
});
test('the sentence of a failed case count says how many rest on the provisional numbers alone', () => {
  const prov = {why: caseFaults('Every Single Word Capitalised Here', config)[0]}, caps = {why: 'SYNTHETIC'}, tt = {why: 'text-transform uppercase'};
  assert.equal(caseSentence([]), '0 not in sentence case');
  assert.equal(caseSentence([caps, tt]), '2 not in sentence case');
  assert.equal(caseSentence([prov, caps, prov]), '3 not in sentence case (2 of them only by the rule "every word capitalised", whose numbers 3 words and 4 letters are provisional)');
  // A node with a word in capitals and every word capitalised rests on the first, which is not provisional.
  assert.deepEqual(caseFaults('SYNTHETIC Every Single Word Here', config).slice(0, 1), ['SYNTHETIC']);
});
test('a failure by the distance between readout and pictures says the distance is provisional', () => {
  assert.equal(readoutSays, READOUT_PX + ' px (provisional)');
});
