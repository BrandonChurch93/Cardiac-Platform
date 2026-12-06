// The parts of the live fixture test (lead, 5 December 2026, 9:36 AM MT: "SPLIT it; the limit is not raised ... Each part keeps
// the unchanged 1,200,000 ms ... The seam is one the table already has ... The parts take their pages from the table, never
// from a list typed a second time ... A test without a browser, failing first: the parts' pages together are exactly the
// table's pages, none missing, none twice"). No browser here. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixtures} from './fixtures/index.mjs';
import {allFixtures, fixtureParts, readings} from './readings.mjs';

// The parts cut from one list of readings, held to the table made from the same list: every row of the table in exactly one
// part, by the row itself and not by a copy of it, and nothing in a part that the table does not hold.
const whole = list => {
  const parts = fixtureParts(list), table = allFixtures(list), had = parts.flatMap(p => p.pages);
  assert.equal(had.length, table.length, 'as many pages in the parts as in the table');
  assert.equal(new Set(had).size, had.length, 'no page twice');
  for (const f of table) assert.equal(had.filter(g => g === f).length, 1, f.name + ' is in exactly one part, as the table\'s own row');
  for (const g of had) assert.ok(table.includes(g), g.name + ' is a row of the table');
  return parts;
};

test('the parts of the live fixture test hold exactly the table\'s pages: none missing, none twice, each the table\'s own row', () => {
  const parts = whole(readings), own = parts.slice(0, 2), theirs = parts.slice(2);
  assert.deepEqual(own.map(p => p.name), ['the judge\'s own pages at the wide size', 'the judge\'s own pages at every other size']);
  // The seams are the table's own: its `size` key, and the seam between the judge's pages and each registered reading's.
  assert.ok(own[0].pages.length > 0 && own[0].pages.every(f => f.size === 'wide' && fixtures.includes(f)));
  assert.ok(own[1].pages.length > 0 && own[1].pages.every(f => f.size !== 'wide' && fixtures.includes(f)));
  assert.deepEqual(theirs.map(p => p.name), readings.map(r => 'the pages of the registered reading ' + r.name));
  readings.forEach((r, i) => assert.equal(theirs[i].pages, r.fixtures, 'a reading\'s part is the reading\'s own list, not a copy'));
  // Each of the judge's parts keeps the table's order.
  for (const p of own) assert.deepEqual(p.pages, fixtures.filter(f => p.pages.includes(f)));
  // With no reading registered there are the judge's two parts and no other, and they are the whole table.
  const none = whole([]); assert.equal(none.length, 2); assert.equal(none[0].pages.length + none[1].pages.length, fixtures.length);
  // Pages another reading registers arrive in the table through the list of readings: they go to a part of that reading's
  // own, whatever their size, and the judge's two parts stay as they were.
  const mine = {name: 'x', fixtures: [{name: 'x-one-wide', size: 'wide', path: '/page.html?case=x-one', expect: {}}, {name: 'x-two-phone', size: 'phone', path: '/page.html?case=x-two', expect: {}}]};
  const more = whole([...readings, mine]);
  assert.equal(more.length, parts.length + 1); assert.equal(more.at(-1).name, 'the pages of the registered reading x'); assert.equal(more.at(-1).pages, mine.fixtures);
  assert.deepEqual(more[0].pages, own[0].pages); assert.deepEqual(more[1].pages, own[1].pages);
  // A row that two readings both register is twice in the table, and the parts do not hide it: the holding fails.
  assert.throws(() => whole([mine, {name: 'y', fixtures: [mine.fixtures[0]]}]), /no page twice/);
});

test('live.test.mjs runs one test for each part under the one unchanged limit, and takes its pages from the parts alone', () => {
  const text = readFileSync(new URL('./live.test.mjs', import.meta.url), 'utf8');
  assert.match(text, /for \(const part of fixtureParts\(\)\) test\('every fixture page is judged as written, in a real browser: ' \+ part\.name,/);
  assert.match(text, /for \(const f of part\.pages\) \{/);
  assert.equal(/allFixtures/.test(text), false, 'the whole table is not asked for beside the parts');
  const limits = [...text.matchAll(/timeout: (\d+)/g)].map(m => Number(m[1]));
  assert.equal(limits.filter(n => n === 1200000).length, 1, 'the parts\' limit is written once, in the loop');
  assert.equal(Math.max(...limits), 1200000, 'no limit above the one the test had');
});
